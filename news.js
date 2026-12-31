
const newsContainer = document.getElementById("officialNews");

function escapeNewsHTML(text) {
    return String(text || "").replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    }[char]));
}

async function loadOfficialNewsPage() {
    try {
        const response = await fetch(
            "data/official.json?v=" + Date.now(),
            { cache: "no-store" }
        );

        if (!response.ok) {
            throw new Error("News data could not be loaded.");
        }

        const articles = await response.json();

        if (!Array.isArray(articles) || articles.length === 0) {
            newsContainer.innerHTML = `
                <div class="news-status">
                    No official news available at the moment.
                </div>
            `;
            return;
        }

        newsContainer.innerHTML = `
            <div class="news-grid">
                ${articles.map(article => {
                    const url = article.url || "";

                    if (!/^https:\/\/([a-z0-9-]+\.)*ea\.com\//i.test(url)) {
                        return "";
                    }

                    return `
                        <a
                            class="news-card"
                            href="${escapeNewsHTML(url)}"
                            target="_blank"
                            rel="noopener noreferrer"
                        >
                            <span class="news-source">
                                ${escapeNewsHTML(article.source || "EA SPORTS FC")}
                            </span>

                            <h2>
                                ${escapeNewsHTML(article.title)}
                            </h2>

                            <p>
                                ${escapeNewsHTML(article.description)}
                            </p>

                            <span class="news-date">
                                ${escapeNewsHTML(article.date || "Official EA Article")}
                            </span>

                            <span class="news-open">
                                Read Official Article →
                            </span>
                        </a>
                    `;
                }).join("")}
            </div>
        `;

    } catch (error) {
        console.error("Official news error:", error);

        newsContainer.innerHTML = `
            <div class="news-status">
                Could not load official news.
                Please try again later.
            </div>
        `;
    }
}

loadOfficialNewsPage();
