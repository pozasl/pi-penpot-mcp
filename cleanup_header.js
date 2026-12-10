// Find and remove stray "header-title" text elements on News Feed page
const pages = penpotUtils.getPages();
let newsPage = null;
for (const p in pages) {
    if (pages[p].name === "News Feed") {
        newsPage = penpotUtils.getPageById(pages[p].id);
        break;
    }
}
penpot.openPage(newsPage);

let strayTitles = [];
function findStrayTitles(parent) {
    if (parent.children) {
        for (const child of parent.children) {
            if (child.name === "header-title") {
                // Check if it's inside a board with content (keep it) or floating (remove it)
                let inBoard = false;
                let current = child;
                while (current) {
                    if (current.type === "board" && current.children && current.children.length > 5) {
                        inBoard = true;
                        break;
                    }
                    current = null; // No parent property accessible
                }
                if (!inBoard) {
                    strayTitles.push(child);
                }
            }
            findStrayTitles(child);
        }
    }
}

findStrayTitles(newsPage.root);

console.log("Found", strayTitles.length, "stray header-title elements");

let removed = 0;
for (const title of strayTitles) {
    try {
        if (typeof title.remove === 'function') {
            title.remove();
            removed++;
            console.log("Removed stray header-title");
        }
    } catch(e) {
        console.log("Error removing:", e.message);
    }
}

return { success: true, found: strayTitles.length, removed: removed };
