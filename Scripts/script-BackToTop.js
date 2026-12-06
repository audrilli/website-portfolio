// "Back to top" button in the footer: scrolls smoothly to the top of the page.
// Without JavaScript the link (href="#") still jumps to the top.

const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

document.querySelectorAll('.btn-back-to-top').forEach((button) => {
    button.addEventListener('click', (event) => {
        event.preventDefault();
        window.scrollTo({ top: 0, behavior: reduceMotion.matches ? 'auto' : 'smooth' });
    });
});
