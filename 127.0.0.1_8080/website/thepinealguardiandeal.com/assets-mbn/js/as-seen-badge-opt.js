(() => {
    const SELECTOR = 'iframe.as-seen-frame';
    const TOLERANCE = 0.25;

    const getFrame = () => document.querySelector(SELECTOR);

    let cachedWidth = -1;
    let cachedExpected = 0;

    const expectedHeight = (frame) => {
        if (window.innerWidth === cachedWidth) return cachedExpected;
        const applied = frame.style.height;
        frame.style.height = '';
        cachedExpected = parseFloat(getComputedStyle(frame).height);
        frame.style.height = applied;
        cachedWidth = window.innerWidth;
        return cachedExpected;
    };

    window.addEventListener('message', (event) => {
        const frame = getFrame();
        if (!frame || event.origin !== new URL(frame.src, location.href).origin) return;

        const reported = event.data?.badgeHeight;
        if (typeof reported !== 'number') return;

        const expected = expectedHeight(frame);
        if (Math.abs(reported - expected) > expected * TOLERANCE) return;

        frame.style.height = `${reported}px`;
    });

    window.addEventListener('resize', () => {
        cachedWidth = -1;
        const frame = getFrame();
        if (frame) frame.style.height = '';
    });
})();
