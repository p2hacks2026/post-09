import { clsx, type ClassValue } from 'clsx'
import { extendTailwindMerge } from 'tailwind-merge'

// theme.css の --text-* で決めた文字の大きさ。tailwind-merge は、知らない text-* を文字の色と見なし、
// あとに text-foreground などが続くと、text-body-s のような文字の大きさを消してしまう
const twMerge = extendTailwindMerge({
  extend: {
    classGroups: {
      'font-size': [{ text: ['display', 'heading', 'heading-s', 'title', 'logo', 'body-l', 'body-s', 'label', 'caption'] }],
    },
  },
})

/** クラスをつなぎ、Tailwind のクラスがぶつかったら後ろのものを残す */
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}
