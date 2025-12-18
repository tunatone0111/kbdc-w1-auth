import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function hexer(message: string): `0x${string}` {
  return `0x${Buffer.from(message, "utf-8").toString("hex")}` as `0x${string}`;
}