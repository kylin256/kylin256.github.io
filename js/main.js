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

/* 表情面板（手机端）
   【问题】Twikoo 给 .OwO 挂了 ClickOutside（document 捕获阶段的 click），只要 click 目标不在
   .OwO 内就把面板收起。手指滑动松手、浏览器在固定定位面板上补发 click 时都会被误判，
   表现就是"滑着滑着面板自己关了""点 tab 面板也关了"。

   【做法】
   1. 把 .OwO 上的 ClickOutside 监听摘掉，换成自己的关闭规则：只有"手指没移动过的点按、
      且点在面板外"才关闭。面板内部的点击一律不管，tab / 表情 / 输入框全部交给 Twikoo。
   2. 滚动优先用浏览器原生滚动（CSS: overflow-y:auto + touch-action:pan-y）；
      万一某台手机上原生滚动没生效（列表 scrollTop 一直没动），自动退回脚本改 scrollTop，
      两种方式不会同时生效，不会互相打架。 */
(function () {
    let startX = 0;
    let startY = 0;
    let moved = false; // 本次手势是否发生过明显位移（=滑动，不是点按）
    let lastTouchAt = 0;

    // 列表滚动兜底
    let list = null;
    let mode = "none"; // none | native | manual
    let baseTop = 0;
    let prevTop = 0;

    function fromTouch(e) {
        if (e.sourceCapabilities && e.sourceCapabilities.firesTouchEvents) return true;
        return Date.now() - lastTouchAt < 1000;
    }

    document.addEventListener("touchstart", function (e) {
        lastTouchAt = Date.now();
        moved = e.touches.length !== 1;

        const el = e.target && e.target.closest ? e.target.closest(".OwO-items") : null;
        if (el && !moved) {
            list = el;
            mode = "none";
            baseTop = prevTop = el.scrollTop;
        } else {
            list = null;
        }

        if (moved) return;
        startX = e.touches[0].clientX;
        startY = e.touches[0].clientY;
    }, { capture: true, passive: true });

    document.addEventListener("touchmove", function (e) {
        lastTouchAt = Date.now();
        if (e.touches.length !== 1) return;

        const y = e.touches[0].clientY;
        if (Math.abs(e.touches[0].clientX - startX) > 8 || Math.abs(y - startY) > 8) moved = true;

        if (!list) return;
        if (!list.isConnected || list.clientHeight === 0) {
            list = null;
            return;
        }

        if (mode === "none") {
            if (list.scrollTop !== prevTop) mode = "native";     // 浏览器自己在滚
            else if (Math.abs(y - startY) > 20) {                 // 浏览器没动，换脚本滚
                mode = "manual";
                baseTop = list.scrollTop;
                startY = y;
                moved = true;
            }
        }
        prevTop = list.scrollTop;

        if (mode === "manual") {
            list.scrollTop = baseTop - (y - startY);
            if (e.cancelable) e.preventDefault();
        }
    }, { capture: true, passive: false });

    document.addEventListener("touchend", function () {
        lastTouchAt = Date.now();
        list = null;
        mode = "none";
    }, { capture: true, passive: true });

    document.addEventListener("mousedown", function (e) {
        if (fromTouch(e)) return;
        moved = false;
        startX = e.clientX;
        startY = e.clientY;
    }, true);

    document.addEventListener("mousemove", function (e) {
        if (fromTouch(e)) return;
        if (Math.abs(e.clientX - startX) > 8 || Math.abs(e.clientY - startY) > 8) moved = true;
    }, true);

    // 摘掉 Twikoo 挂在 .OwO 上的 ClickOutside（Twikoo 异步渲染，先轮询几秒）
    function dropClickOutside() {
        const el = document.querySelector(".OwO");
        if (!el || !el.__tkClickoutside) return;
        document.removeEventListener("click", el.__tkClickoutside, true);
        delete el.__tkClickoutside;
    }
    dropClickOutside();
    // Twikoo 重新渲染时可能把这个监听再挂回来，所以持续巡检（每秒一次，开销可忽略）
    setInterval(dropClickOutside, 1000);

    // 只有"没滑动过的点按、且点在面板外"才收起面板
    window.addEventListener("click", function (e) {
        const el = document.querySelector(".OwO");
        if (!el || !el.classList.contains("OwO-open")) return;
        const t = e.target;
        if (!(t instanceof Element)) return; // 浏览器补发的、目标是 document 的 click，忽略
        if (t.closest(".OwO")) return;       // 点在面板里（tab / 表情 / 滚动条）一律不关
        if (moved) { moved = false; return; } // 刚滑完补发的那一下，不关
        el.classList.remove("OwO-open");
    }, true);
})();