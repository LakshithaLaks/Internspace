(function () {
    var STORAGE_KEY = "internspace-theme";
    try {
        var saved = localStorage.getItem(STORAGE_KEY);
        var theme = saved;
        if (theme !== "light" && theme !== "dark") {
            theme =
                window.matchMedia &&
                window.matchMedia("(prefers-color-scheme: dark)").matches
                    ? "dark"
                    : "light";
        }
        document.documentElement.setAttribute("data-theme", theme);
    } catch (e) {
        document.documentElement.setAttribute("data-theme", "light");
    }
})();
