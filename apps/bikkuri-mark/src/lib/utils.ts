import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'

/** クラスをつなぎ、Tailwind のクラスがぶつかったら後ろのものを残す */
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}
