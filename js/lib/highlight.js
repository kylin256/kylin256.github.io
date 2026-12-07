mixins.highlight = {
    data() {
        return { copying: false };
    },
    created() {
        hljs.configure({ ignoreUnescapedHTML: true });
        this.renderers.push(this.highlight);
    },
    methods: {
        sleep(ms) {
            return new Promise((resolve) => setTimeout(resolve, ms));
        },
        highlight() {
            let codes = document.querySelectorAll("pre");
            for (let i of codes) {
                // mermaid 图表由 mermaid 自己渲染成 SVG，这里再覆盖 innerHTML 会把图换成代码
                if (i.classList.contains("mermaid") || i.querySelector("svg")) continue;
                let code = i.textContent;
                let highlighted;
                let language = "plaintext";
                let label = "plaintext";
                // 如果出错直接跳过，避免和mermaid渲染冲突
                try {
                    language = [...i.classList, ...i.firstChild.classList][0] || "plaintext";
                } catch {
                    continue;
                }
                // 兼容 hexo-renderer-markdown-it 的 language-xxx 写法
                if (language.startsWith("language-")) {
                    language = language.slice("language-".length);
                }
                // ```mermaid-src / ```mermaid-code：只展示 mermaid 源码，按纯文本高亮，标签仍显示 mermaid
                if (language === "mermaid-src" || language === "mermaid-code") {
                    label = "mermaid";
                    language = "plaintext";
                } else {
                    label = language;
                }
                try {
                    highlighted = hljs.highlight(code, { language }).value;
                } catch {
                    highlighted = code
                        .replace(/&/g, "&amp;")
                        .replace(/</g, "&lt;")
                        .replace(/>/g, "&gt;");
                }
                i.innerHTML = `
                <div class="code-content hljs">${highlighted}</div>
                <div class="language">${label}</div>
                <div class="copycode">
                    <i class="fa-solid fa-copy fa-fw"></i>
                    <i class="fa-solid fa-check fa-fw"></i>
                </div>
                `;
                let content = i.querySelector(".code-content");
                hljs.lineNumbersBlock(content, { singleLine: true });
                let copycode = i.querySelector(".copycode");
                copycode.addEventListener("click", async () => {
                    if (this.copying) return;
                    this.copying = true;
                    copycode.classList.add("copied");
                    await navigator.clipboard.writeText(code);
                    await this.sleep(1000);
                    copycode.classList.remove("copied");
                    this.copying = false;
                });
            }
        },
    },
};
