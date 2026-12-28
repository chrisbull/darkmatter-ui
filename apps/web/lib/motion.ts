/** Small maths used by the scroll scenes. */
export const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v))
export const mix = (a: number, b: number, t: number) => a + (b - a) * t
/** How far p has got between a and b, from 0 to 1. */
export const span = (p: number, a: number, b: number) => clamp((p - a) / (b - a))
export const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2)

/** Shows caption n of a list. In the still version all of them show. */
export function showStep(list: ArrayLike<HTMLElement>, n: number, still: boolean) {
  Array.from(list).forEach((el, i) => {
    el.classList.toggle('on', i === n)
    el.inert = !still && i !== n
  })
}
