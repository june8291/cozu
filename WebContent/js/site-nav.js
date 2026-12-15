(() => {
	const nav = document.querySelector("[data-auth-nav]");
	if (!nav) return;

	const sharedLinks = [
		["Home", "index.html"],
		["About", "about.html"],
		["Products & Capabilities", "product.html"],
		["Contact", "contact.html"]
	];

	function addLink(label, href, active = false) {
		const link = document.createElement("a");
		link.textContent = label;
		link.href = href;
		if (active) {
			link.classList.add("active");
			link.setAttribute("aria-current", "page");
		}
		nav.appendChild(link);
	}

	fetch("auth-status", { credentials: "same-origin", cache: "no-store" })
		.then(response => response.ok ? response.json() : Promise.reject())
		.then(data => {
			const authStatus = data.status;
			const currentPage = location.pathname.split("/").pop() || "index.html";
			if (authStatus === "password-change-required") {
				addWelcomeBar(data.fullName);
				if (!location.pathname.endsWith("/change-password")) {
					location.assign("change-password");
					return;
				}
				nav.replaceChildren();
				addLink("Logout", "logout");
				return;
			}
			const signedIn = authStatus === "authenticated" || authStatus === "administrator";
			const isAdministrator = authStatus === "administrator";
			nav.replaceChildren();
			for (const [label, href] of sharedLinks) {
				addLink(label, href, currentPage === href);
			}
			if (isAdministrator) addLink("Administrator", "administrator.html", currentPage === "administrator.html");
			if (signedIn) {
				addWelcomeBar(data.fullName);
				addLink("Logout", "logout");
			} else {
				addLink("Login", "login.html", currentPage === "login.html");
			}
		})
		.catch(() => {});

	function addWelcomeBar(fullName) {
		if (!fullName) return;
		const header = document.querySelector(".site-header");
		if (!header) return;
		const bar = document.createElement("div");
		bar.className = "account-welcome-bar";
		const inner = document.createElement("div");
		inner.className = "account-welcome-inner";
		inner.textContent = "Welcome, " + fullName;
		bar.appendChild(inner);
		header.before(bar);
	}
})();
