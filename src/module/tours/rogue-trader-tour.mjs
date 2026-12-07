export class RogueTraderTour extends foundry.nue.Tour {

    async waitForElement(selector) {
        return new Promise((resolve, reject) => {
            let element = document.querySelector(selector);
            if (element) {
                resolve();
                return;
            }

            const observer = new MutationObserver((mutations, observer) => {
                document.querySelectorAll(selector).forEach((el) => {
                    resolve(el);
                    observer.disconnect();
                });
            })

            observer.observe(document.body, {
                childList: true,
                subtree: true
            });
            setTimeout(() => {
                observer.disconnect();
                resolve();
            }, 10000);
        });
    }

    async _preStep() {
        await super._preStep();
        await this.waitForElement(this.currentStep.selector);
    }

    async _postStep() {
        await super._postStep();
        if (this.stepIndex < 0 || !this.hasNext)
            return;

        if (!this.currentStep.action)
            return;

        if(this.triggerReset) {
            this.triggerReset = false;
            return;
        }
        let target = this.currentStep.target ? this.currentStep.target : this.currentStep.selector;
        switch (this.currentStep.action) {
            case "click":
                document.querySelector(target).click();
                break;
            case "scrollTo":
                document.querySelector(target).scrollIntoView({ block: "start", inline: "nearest" });
                break;
        }
    }

    async reset() {
        if(this.status != "completed")
            this.triggerReset = true;
        await super.reset();
    }
}
