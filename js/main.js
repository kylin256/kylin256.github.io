const app = Vue.createApp({
    mixins: Object.values(mixins),
    data() {
        return {
            loading: true,
            hiddenMenu: false,
            showMenuItems: false,
            menuColor: false,
            scrollTop: 0,
            renderers: [],
        };
    },
    created() {
        window.addEventListener("load", () => {
            this.loading = false;
        });
    },
    mounted() {
        window.addEventListener("scroll", this.handleScroll, true);
        this.render();
    },
    methods: {
        render() {
            for (let i of this.renderers) i();
        },
        handleScroll() {
            let wrap = this.$refs.homePostsWrap;
            let newScrollTop = document.documentElement.scrollTop;
            if (this.scrollTop < newScrollTop) {
                this.hiddenMenu = true;
                this.showMenuItems = false;
            } else this.hiddenMenu = false;
            if (wrap) {
                if (newScrollTop <= window.innerHeight - 100) this.menuColor = true;
                else this.menuColor = false;
                if (newScrollTop <= 400) wrap.style.top = "-" + newScrollTop / 5 + "px";
                else wrap.style.top = "-80px";
            }
            this.scrollTop = newScrollTop;
        },
    },
});
app.mount("#layout");

/* 表情面板：手指拖动列表滚动（不依赖浏览器原生滚动），并区分"滑动/点选" */
(function () {
    let drag = null;
    let moved = false;
    let movedTimer = null;

    function getList(target) {
        return target && target.closest ? target.closest('.OwO-items') : null;
    }

    document.addEventListener('pointerdown', function (e) {
        const list = getList(e.target);
        if (!list) return;
        if (e.pointerType === 'mouse' && e.button !== 0) return;

        drag = {
            list: list,
            startY: e.clientY,
            startTop: list.scrollTop,
            lastY: e.clientY,
            lastT: Date.now(),
            v: 0,
        };
        moved = false;
        clearTimeout(movedTimer);
        try {
            list.setPointerCapture(e.pointerId);
        } catch (err) {}
    }, true);

    document.addEventListener('pointermove', function (e) {
        if (!drag) return;

        const dy = e.clientY - drag.startY;
        if (Math.abs(dy) > 6) moved = true;
        drag.list.scrollTop = drag.startTop - dy;

        const now = Date.now();
        const dt = now - drag.lastT;
        if (dt > 0) drag.v = (e.clientY - drag.lastY) / dt;
        drag.lastY = e.clientY;
        drag.lastT = now;
    }, true);

    function endDrag() {
        if (!drag) return;

        const list = drag.list;
        let vel = drag.v * 16;
        drag = null;

        // 轻微惯性，停得快一点，避免滑过头
        if (Math.abs(vel) > 1) {
            (function step() {
                if (Math.abs(vel) < 0.5) return;
                list.scrollTop -= vel;
                vel *= 0.9;
                requestAnimationFrame(step);
            })();
        }

        // 手指抬起后浏览器会补一个 click，等它过去再允许点选
        clearTimeout(movedTimer);
        movedTimer = setTimeout(function () {
            moved = false;
        }, 300);
    }

    document.addEventListener('pointerup', endDrag, true);
    document.addEventListener('pointercancel', endDrag, true);

    // 必须挂在 window 捕获阶段：Twikoo 在更外层就监听了 click 并会收起面板
    window.addEventListener('click', function (e) {
        if (!moved) return;
        // 拖动刚结束时浏览器补发的 click 一律吃掉，否则会被 Twikoo 当成"点选表情/点外关闭"
        e.stopPropagation();
        e.preventDefault();
        moved = false;
    }, true);
})();
