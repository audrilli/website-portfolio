// Header and Footer "scrolling" state.
// While the page scrolls, .is-scrolling is set on .Header and .Footer;
// it is removed once scrolling has paused for --header-scroll-end-delay.
// The logo's distance to the middle is measured here (--logo-shift);
// the motion and fades are in Styles/styleHeaderScroll.css.

const bars = [...document.querySelectorAll('.Header, .Footer')];
const ACTIVE_CLASS = 'is-scrolling';

function endDelay() {
    const value = getComputedStyle(document.documentElement)
        .getPropertyValue('--header-scroll-end-delay').trim();
    const ms = value.endsWith('ms') ? parseFloat(value) : parseFloat(value) * 1000;
    return Number.isFinite(ms) ? ms : 200;
}

// Horizontal distance from the logo's resting place to the bar's middle.
// offsetLeft ignores transforms, so this also works mid-animation.
function measure(bar) {
    const logo = bar.querySelector('.Logo');
    if (!logo) return;
    let left = 0;
    for (let el = logo; el && el !== bar; el = el.offsetParent) left += el.offsetLeft;
    const shift = bar.clientWidth / 2 - (left + logo.offsetWidth / 2);
    bar.style.setProperty('--logo-shift', `${shift}px`);
}

let timer = null;

function onScroll() {
    if (!timer) {
        bars.forEach((bar) => {
            measure(bar);
            bar.classList.add(ACTIVE_CLASS);
        });
    }
    clearTimeout(timer);
    timer = setTimeout(() => {
        timer = null;
        bars.forEach((bar) => bar.classList.remove(ACTIVE_CLASS));
    }, endDelay());
}

if (bars.length) {
    // capture: also catches scrolling inside other scroll containers
    document.addEventListener('scroll', onScroll, { passive: true, capture: true });
    window.addEventListener('resize', () => bars.forEach(measure));
}
