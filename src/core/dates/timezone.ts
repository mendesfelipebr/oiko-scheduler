/**
 * Conversões entre instantes (ms) e o relógio local do `timeZone` da agenda.
 */
import { TZDate } from "@date-fns/tz";
import type { DateString, DateTimeString } from "../../types";
import { toDateString } from "./calendar";

const validity = new Map<string, boolean>();

export function getDeviceTimeZone(): string {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
  } catch {
    return "UTC";
  }
}

export function isValidTimeZone(timeZone: unknown): timeZone is string {
  if (typeof timeZone !== "string" || timeZone === "") return false;
  const cached = validity.get(timeZone);
  if (cached !== undefined) return cached;

  let valid = true;
  try {
    new Intl.DateTimeFormat("en-US", { timeZone });
  } catch {
    valid = false;
  }
  validity.set(timeZone, valid);
  return valid;
}

/** Usa o fuso informado se for válido; senão, o do dispositivo. */
export function resolveTimeZone(timeZone?: string): string {
  return isValidTimeZone(timeZone) ? timeZone : getDeviceTimeZone();
}

/** Dia (no fuso) em que o instante acontece. */
export function toZonedDate(instant: number, timeZone: string): DateString {
  const zoned = new TZDate(instant, timeZone);
  return toDateString(zoned.getFullYear(), zoned.getMonth() + 1, zoned.getDate());
}

/** Minutos desde a meia-noite, no relógio do fuso (0–1439, com fração de segundos). */
export function getZonedMinutes(instant: number, timeZone: string): number {
  const zoned = new TZDate(instant, timeZone);
  return zoned.getHours() * 60 + zoned.getMinutes() + zoned.getSeconds() / 60;
}

/**
 * Instante correspondente a `date` + `minutes` no relógio do fuso.
 * Horários que não existem (início do horário de verão) avançam para o próximo válido.
 */
export function zonedTimeToInstant(date: DateString, minutes: number, timeZone: string): number {
  const days = Math.floor(minutes / 1440);
  const rest = minutes - days * 1440;
  return new TZDate(
    Number(date.slice(0, 4)),
    Number(date.slice(5, 7)) - 1,
    Number(date.slice(8, 10)) + days,
    Math.floor(rest / 60),
    Math.floor(rest % 60),
    timeZone,
  ).getTime();
}

/** Instante da meia-noite de `date` no fuso. */
export function startOfDayInstant(date: DateString, timeZone: string): number {
  return zonedTimeToInstant(date, 0, timeZone);
}

/** "Hoje" no fuso. */
export function todayIn(timeZone: string, now: number = Date.now()): DateString {
  return toZonedDate(now, timeZone);
}

/** Instante → "2026-12-06T19:00:00-03:00", com o deslocamento do fuso naquele momento. */
export function toOffsetDateTime(instant: number, timeZone: string): DateTimeString {
  const zoned = new TZDate(instant, timeZone);
  const offset = -zoned.getTimezoneOffset();
  const sign = offset >= 0 ? "+" : "-";
  const abs = Math.abs(offset);
  const pad = (n: number) => String(n).padStart(2, "0");

  return (
    `${toDateString(zoned.getFullYear(), zoned.getMonth() + 1, zoned.getDate())}` +
    `T${pad(zoned.getHours())}:${pad(zoned.getMinutes())}:${pad(zoned.getSeconds())}` +
    `${sign}${pad(Math.floor(abs / 60))}:${pad(abs % 60)}`
  );
}
