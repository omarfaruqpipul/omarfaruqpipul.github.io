/** Progressive page entrances: content is visible in the HTML at all times.
 * Cards stagger within their parent; containers with H1/H2 only fade so the
 * sticky-heading controller measures stable positions throughout animation.
 */
import { heroMotion } from '../lib/hero-motion';
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const print = matchMedia('print');
const animations = new Set<Animation>();
const cancel = () => {
  animations.forEach((animation) => animation.cancel());
  animations.clear();
};
const motionChanged = () => {
  if (reduced.matches || print.matches) cancel();
};
reduced.addEventListener('change', motionChanged);
print.addEventListener('change', motionChanged);
document.addEventListener('visibilitychange', () => {
  if (document.hidden) cancel();
});
const observer = new IntersectionObserver(
  (entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      observer.unobserve(entry.target);
      if (reduced.matches || print.matches || document.hidden) return;
      const element = entry.target as HTMLElement;
      const siblings = [...(element.parentElement?.children || [])].filter((child) =>
        child.matches('[data-reveal], [data-hero-enter]'),
      );
      const delay =
        Math.min(Math.max(siblings.indexOf(element), 0), 3) * heroMotion.entranceStagger;
      const translate = element.querySelector('h1, h2') ? '0 0' : '0 10px';
      const animation = element.animate(
        [
          { opacity: 0.45, translate },
          { opacity: 1, translate: '0 0' },
        ],
        {
          duration: heroMotion.entranceDuration,
          delay,
          easing: 'cubic-bezier(.2,.7,.2,1)',
          fill: 'backwards',
        },
      );
      animations.add(animation);
      animation.addEventListener('finish', () => animations.delete(animation), { once: true });
    });
  },
  { threshold: 0.08 },
);
document
  .querySelectorAll('[data-reveal], [data-hero-enter]')
  .forEach((element) => observer.observe(element));
