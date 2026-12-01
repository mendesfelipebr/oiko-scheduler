import { expect, test, type Page } from "@playwright/test";

// "Hoje" fixo: 02/12/2026, 12:00 em São Paulo. Os dados da demo ficam em dezembro/2026.
test.beforeEach(async ({ page }) => {
  await page.clock.setFixedTime(new Date("2026-12-02T12:00:00-03:00"));
});

const calendar = (page: Page) => page.locator(".oiko-scheduler");

test.describe("mês", () => {
  test("mostra o mês atual e navega", async ({ page }) => {
    await page.goto("/?theme=light");
    await expect(page.getByRole("heading", { name: "Dezembro de 2026" })).toBeVisible();

    await page.getByRole("button", { name: "Próximo" }).click();
    await expect(page.getByRole("heading", { name: "Janeiro de 2027" })).toBeVisible();

    await page.getByRole("button", { name: "Hoje" }).click();
    await expect(page.getByRole("heading", { name: "Dezembro de 2026" })).toBeVisible();
  });

  test("o layout segue a largura do container, não da janela", async ({ page }, info) => {
    test.skip(info.project.name !== "desktop", "cenário de janela larga");

    await page.goto("/?theme=light&sidebar=0");
    await expect(calendar(page)).toHaveAttribute("data-layout", "regular");

    // A janela continua larga, mas a agenda fica estreita (ex.: ao lado de um menu).
    await page.goto("/?theme=light&sidebar=0&width=35");
    await expect(calendar(page)).toHaveAttribute("data-layout", "compact");
  });
});

test.describe("layout regular", () => {
  test.skip(({ isMobile }) => isMobile, "layout compacto no celular");

  test('"+N mais" abre todos os eventos do dia', async ({ page }) => {
    await page.goto("/?theme=light&sidebar=0");
    await page.getByRole("button", { name: "+3 mais" }).click();
    const dialog = page.getByRole("dialog", { name: "Domingo, 20 de dezembro" });
    await expect(dialog.getByRole("button", { name: /^Culto da noite/ })).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();
  });

  test("cria um evento pelo formulário embutido", async ({ page }) => {
    await page.goto("/?theme=light&sidebar=0");
    await page.getByRole("button", { name: "terça-feira, 15 de dezembro de 2026" }).click();

    const dialog = page.getByRole("dialog", { name: "Adicionar evento" });
    await expect(dialog.getByLabel("Dia inteiro")).toBeChecked();
    await dialog.getByLabel("Título").fill("Mutirão de limpeza");
    await dialog.getByRole("button", { name: "Salvar" }).click();

    await expect(dialog).toBeHidden();
    await expect(page.getByRole("button", { name: /^Mutirão de limpeza/ })).toBeVisible();
  });

  test("erro da API mantém o formulário aberto com a mensagem", async ({ page }) => {
    await page.goto("/?theme=light&sidebar=0&fail=1");
    await page.getByRole("button", { name: "Adicionar evento" }).click();

    const dialog = page.getByRole("dialog", { name: "Adicionar evento" });
    await dialog.getByLabel("Título").fill("Vai falhar");
    await dialog.getByRole("button", { name: "Salvar" }).click();

    await expect(dialog.getByRole("alert")).toHaveText("API simulada: falha ao salvar.");
    await expect(dialog.getByLabel("Título")).toHaveValue("Vai falhar");
  });

  test("evento somente leitura abre sem campos editáveis", async ({ page }) => {
    await page.goto("/?theme=light&sidebar=0");
    await page.getByRole("button", { name: /^Culto de domingo/ }).click();
    const dialog = page.getByRole("dialog", { name: "Culto de domingo" });
    await expect(dialog.getByLabel("Título")).toBeDisabled();
    await expect(dialog.getByRole("button", { name: "Salvar" })).toHaveCount(0);
  });

  test("formulário externo: a aplicação abre o próprio modal", async ({ page }) => {
    await page.goto("/?theme=light&sidebar=0&form=external");
    await page.getByRole("button", { name: "terça-feira, 15 de dezembro de 2026" }).click();
    await expect(page.getByRole("dialog", { name: "Modal do Church Services" })).toBeVisible();
    await expect(page.getByRole("dialog", { name: "Adicionar evento" })).toHaveCount(0);
  });

  test("semana: eventos simultâneos lado a lado", async ({ page }) => {
    await page.goto("/?theme=light&sidebar=0&view=week&date=2026-12-20");
    const escola = page.getByRole("button", { name: /^Escola bíblica/ });
    const culto = page.getByRole("button", { name: /^Culto da manhã/ });
    const a = await escola.boundingBox();
    const b = await culto.boundingBox();
    expect(a && b && b.x >= a.x + a.width - 2).toBeTruthy();
  });
});

test.describe("layout compacto", () => {
  test.skip(({ isMobile }) => !isMobile, "só no celular");

  test("mês com pontos e painel do dia selecionado", async ({ page }) => {
    await page.goto("/?theme=light&sidebar=0&date=2026-12-20");
    await expect(calendar(page)).toHaveAttribute("data-layout", "compact");

    const panel = page.getByRole("region", { name: "Domingo, 20 de dezembro" });
    await expect(panel.getByRole("button", { name: /^Culto da noite/ })).toBeVisible();

    await page.getByRole("button", { name: /^domingo, 6 de dezembro de 2026/ }).click();
    await expect(
      page
        .getByRole("region", { name: "Domingo, 6 de dezembro" })
        .getByRole("button", { name: /^Culto de domingo/ }),
    ).toBeVisible();
  });

  for (const [view, cards] of [
    ["week", 7],
    ["fortnight", 14],
  ] as const) {
    test(`${view}: cartões de dia, sem rolagem horizontal`, async ({ page }) => {
      await page.goto(`/?theme=light&sidebar=0&view=${view}&date=2026-12-20`);
      await expect(page.locator(".oiko-daycards__day")).toHaveCount(cards);
      await expect(page.locator(".oiko-timegrid")).toHaveCount(0);

      const domingo = page.getByRole("listitem", { name: "domingo, 20 de dezembro" });
      await expect(domingo.getByRole("button", { name: /^Culto da noite/ })).toBeVisible();

      const overflow = await page
        .locator(".oiko-scheduler")
        .evaluate((el) => el.scrollWidth - el.clientWidth);
      expect(overflow).toBeLessThanOrEqual(0);
    });
  }

  test("a página não rola na horizontal", async ({ page }) => {
    await page.goto("/?theme=light&sidebar=0");
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(overflow).toBeLessThanOrEqual(0);
  });
});
