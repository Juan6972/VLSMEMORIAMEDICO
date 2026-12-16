document.addEventListener("DOMContentLoaded", function () {
    const slider = document.querySelector(".bonus-slider");
    const slides = document.querySelectorAll(".bonus-slide");
    const dots = document.querySelectorAll(".bonus-dots span");
    const prev = document.querySelector(".bonus-arrow-left");
    const next = document.querySelector(".bonus-arrow-right");
    if (!slider || !slides.length) return;
    let index = 0;

    function update() {
        // Update dots
        dots.forEach((dot, i) => {
            const isActive = i === index;
            dot.classList.toggle("active", isActive);
            dot.setAttribute("aria-current", isActive ? "true" : "false");
        });
        // Update arrows
        prev?.classList.toggle("disabled", index === 0);
        next?.classList.toggle("disabled", index === slides.length - 1);
    }

    function goToSlide(i) {
        index = Math.max(0, Math.min(i, slides.length - 1));
        slider.scrollTo({
            left: index * slider.offsetWidth,
            behavior: "smooth"
        });
        update();
    }

    // Next
    next?.addEventListener("click", () => {
        if (index < slides.length - 1) {
            goToSlide(index + 1);
        }
    });
    // Previous
    prev?.addEventListener("click", () => {
        if (index > 0) {
            goToSlide(index - 1);
        }
    });
    // Dots
    dots.forEach((dot, i) => {
        dot.setAttribute("role", "button");
        dot.setAttribute("tabindex", "0");
        dot.setAttribute("aria-label", "Go to bonus " + (i + 1));
        dot.addEventListener("click", () => {
            goToSlide(i);
        });
        dot.addEventListener("keydown", (e) => {
            if (e.key === "Enter" || e.key === " " || e.key === "Spacebar") {
                e.preventDefault();
                goToSlide(i);
            }
        });
    });
    // Swipe / manual scroll
    let scrollTimer;
    slider.addEventListener("scroll", () => {
        clearTimeout(scrollTimer);
        scrollTimer = setTimeout(() => {
            index = Math.round(
                slider.scrollLeft / slider.offsetWidth
            );
            update();
        }, 50);
    });
    // Initial state
    update();
});

//Mobile ATC JS code

document.addEventListener("DOMContentLoaded", function () {

    // === STEP 1: Namespace radio names so each ATC section's BOTTLE selection is independent ===
    document.querySelectorAll(".header__atc").forEach(function (section, index) {

        // Rename bottle-pack radios: payment-pack -> payment-pack-0, payment-pack-1, ...
        section.querySelectorAll('input[name="payment-pack"]').forEach(function (input) {
            input.name = "payment-pack-" + index;
        });

        // Rename plan radios: plan-1/plan-2/plan-3 -> plan-1-0, plan-2-0, plan-3-0, etc.
        section.querySelectorAll('input[name^="plan-"]').forEach(function (input) {
            const base = input.name; // e.g. "plan-3"
            input.name = base + "-" + index;
        });
    });

    // === STEP 2: Shared plan state across ALL ATC sections (this is what syncs Subscribe/One-time) ===
    let currentPlan = "subscribe";

    // Build a state object per section so we can update all of them together
    const sectionStates = [];

    document.querySelectorAll(".header__atc").forEach(function (section) {

        const cards = section.querySelectorAll(".atc-card");
        if (!cards.length) return;

        const state = {
            section: section,
            cards: cards,
            totalPrice: section.querySelector(".price-info__total b"),
            originalPrice: section.querySelector(".price-info__total del"),
            savePrice: section.querySelector(".price-info__save"),
            atcButton: section.querySelector(".atc-button-mb"),
            activeCard: null
        };

        sectionStates.push(state);
    });

    function updatePrice(state, card) {
        if (!card) return;

        state.activeCard = card;

        let total, original, save, link;

        if (currentPlan === "subscribe") {
            total = card.dataset.subTotal;
            original = card.dataset.subOriginal;
            save = card.dataset.subSave;
            link = card.dataset.linkSub;
        } else {
            total = card.dataset.otTotal;
            original = card.dataset.otOriginal;
            save = card.dataset.otSave;
            link = card.dataset.linkOt;
        }

        if (state.totalPrice) state.totalPrice.textContent = "$" + (total || "0");

        if (state.originalPrice) {
            if (original && Number(original) > Number(total)) {
                state.originalPrice.textContent = "$" + original;
                state.originalPrice.style.display = "inline";
            } else {
                state.originalPrice.style.display = "none";
            }
        }

        if (state.savePrice) {
            state.savePrice.textContent = save && Number(save) > 0 ? "YOU SAVE $" + save : "";
        }

        if (state.atcButton && link) state.atcButton.href = link;

        state.cards.forEach(function (item) {
            item.classList.remove("active");
        });
        card.classList.add("active");

        syncPlanUI(state);
    }

    function syncPlanUI(state) {
        state.cards.forEach(function (card) {
            const oneTime = card.querySelector('input[value="onetime"]');
            const subscribe = card.querySelector('input[value="subscribe"]');

            if (currentPlan === "subscribe") {
                if (subscribe) subscribe.checked = true;
                if (oneTime) oneTime.checked = false;
            } else {
                if (oneTime) oneTime.checked = true;
                if (subscribe) subscribe.checked = false;
            }

            card.querySelectorAll(".plan-option-mb").forEach(function (option) {
                const radio = option.querySelector('input[type="radio"]');
                if (radio) option.classList.toggle("selected", radio.checked);
            });
        });

        updateBottlePrices(state);
    }

    function updateBottlePrices(state) {
        state.cards.forEach(function (card) {
            const priceEl = card.querySelector(".main_pp_mb");
            if (!priceEl) return;
            const price = currentPlan === "subscribe" ? card.dataset.subPerBottle : card.dataset.otPerBottle;
            if (price) priceEl.textContent = "$" + price;
        });
    }

    // Called whenever the plan (subscribe/one-time) changes in ANY section.
    // Applies the new global plan to every section, using each section's own active card.
    function applyPlanToAllSections() {
        sectionStates.forEach(function (state) {
            const card = state.activeCard || state.cards[0];
            updatePrice(state, card);
        });
    }

    // === STEP 3: Wire up events per section ===
    sectionStates.forEach(function (state) {

        state.cards.forEach(function (card) {
            card.addEventListener("click", function (e) {
                if (e.target.closest(".plan-option-mb")) return;

                const bottleRadio = card.querySelector('input[type="radio"]:not(.plan-option-mb input)');
                const packRadio = card.querySelector('input[name^="payment-pack"]');
                if (packRadio) packRadio.checked = true;

                const planRadio = card.querySelector('input[value="' + currentPlan + '"]');
                if (planRadio) planRadio.checked = true;

                // Bottle selection stays local to this section only
                updatePrice(state, card);
            });

            card.querySelectorAll(".plan-option-mb").forEach(function (option) {
                option.addEventListener("click", function (e) {
                    e.stopPropagation();

                    const radio = option.querySelector('input[type="radio"]');
                    if (!radio) return;

                    // This is a GLOBAL change: update shared plan then re-apply to every section
                    currentPlan = radio.value === "subscribe" ? "subscribe" : "onetime";

                    const packRadio = card.querySelector('input[name^="payment-pack"]');
                    if (packRadio) packRadio.checked = true;

                    updatePrice(state, card);       // update this section (records active card)
                    applyPlanToAllSections();        // sync plan across all other sections
                });
            });
        });

        // Initial render for this section
        const selectedBottle = state.section.querySelector('input[name^="payment-pack"]:checked');
        updatePrice(state, selectedBottle ? selectedBottle.closest(".atc-card") : state.cards[0]);
    });

});

