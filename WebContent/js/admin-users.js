(() => {
	const list = document.getElementById("admin-users-list");
	const searchInput = document.getElementById("admin-user-search");
	const pagination = document.getElementById("admin-users-pagination");
	const previousPage = document.getElementById("admin-users-previous");
	const nextPage = document.getElementById("admin-users-next");
	const pageLabel = document.getElementById("admin-users-page");
	const status = document.getElementById("users-status");
	const productsPanel = document.getElementById("admin-products-panel");
	const usersPanel = document.getElementById("admin-users-panel");
	const productsTab = document.getElementById("products-tab-button");
	const usersTab = document.getElementById("users-tab-button");
	const messagesPanel = document.getElementById("admin-messages-panel");
	const emailPanel = document.getElementById("admin-email-panel");
	const messagesTab = document.getElementById("messages-tab-button");
	const emailTab = document.getElementById("email-tab-button");
	const filtersPanel = document.getElementById("admin-filters-panel");
	const filtersTab = document.getElementById("filters-tab-button");
	if (!list || !status || !productsPanel || !usersPanel || !productsTab || !usersTab
		|| !messagesPanel || !emailPanel || !messagesTab || !emailTab || !filtersPanel || !filtersTab) return;

	let csrfToken = "";
	let users = [];
	let currentPage = 1;
	const pageSize = 10;
	const query = new URLSearchParams(location.search);
	const messages = {
		saved: "User details saved.",
		deleted: "User account deleted.",
		"password-sent": "A temporary password was emailed to the user. They must change it after signing in.",
		"email-failed": "The password was not reset because the email could not be sent. Check the Resend API key, sender address, and domain verification.",
		protected: "The administrator account cannot be changed or deleted.",
		invalid: "Please check the name and email address and try again.",
		failed: "The requested user account change could not be completed. Check database setup and try again."
	};
	status.textContent = messages[query.get("userStatus")] || "";
	status.hidden = !status.textContent;

	function selectTab(tab) {
		const selected = ["products", "users", "messages", "email", "filters"].includes(tab) ? tab : "products";
		const panels = { products: productsPanel, users: usersPanel, messages: messagesPanel, email: emailPanel, filters: filtersPanel };
		const tabs = { products: productsTab, users: usersTab, messages: messagesTab, email: emailTab, filters: filtersTab };
		for (const [name, panel] of Object.entries(panels)) {
			const active = name === selected;
			panel.hidden = !active;
			tabs[name].classList.toggle("active", active);
			tabs[name].setAttribute("aria-selected", String(active));
		}
		query.set("tab", selected);
		history.replaceState(null, "", location.pathname + "?" + query.toString());
	}
	productsTab.addEventListener("click", () => selectTab("products"));
	usersTab.addEventListener("click", () => selectTab("users"));
	messagesTab.addEventListener("click", () => selectTab("messages"));
	emailTab.addEventListener("click", () => selectTab("email"));
	filtersTab.addEventListener("click", () => selectTab("filters"));
	selectTab(query.get("tab"));

	function field(labelText, name, value, type = "text", maxLength = 150) {
		const wrapper = document.createElement("label");
		wrapper.className = "admin-user-field";
		wrapper.append(document.createTextNode(labelText));
		const input = document.createElement("input");
		input.name = name;
		input.type = type;
		input.value = value || "";
		input.maxLength = maxLength;
		input.required = true;
		if (type === "email") input.autocomplete = "email";
		wrapper.appendChild(input);
		return wrapper;
	}

	function renderUser(user) {
		const card = document.createElement("article");
		card.className = "admin-user" + (user.administrator ? " protected-admin-user" : "");
		const heading = document.createElement("div");
		heading.className = "admin-user-heading";
		const title = document.createElement("h4");
		title.textContent = user.fullName || user.email;
		heading.appendChild(title);
		if (user.administrator) {
			const badge = document.createElement("span");
			badge.className = "product-status status-published";
			badge.textContent = "Protected administrator";
			heading.appendChild(badge);
		}
		card.appendChild(heading);
		const form = document.createElement("form");
		form.className = "admin-user-form";
		form.method = "post";
		form.action = "administrator-users";
		const id = document.createElement("input");
		id.type = "hidden";
		id.name = "id";
		id.value = user.id;
		const token = document.createElement("input");
		token.type = "hidden";
		token.name = "csrfToken";
		token.value = csrfToken;
		const action = document.createElement("input");
		action.type = "hidden";
		action.name = "action";
		action.value = "update";
		form.append(id, token, action, field("Full name", "fullName", user.fullName),
			field("Email address", "email", user.email, "email", 254));
		if (user.administrator) {
			form.querySelectorAll(".admin-user-field input").forEach(input => input.disabled = true);
		}
		const buttons = document.createElement("div");
		buttons.className = "admin-user-actions";
		if (user.administrator) {
			const note = document.createElement("span");
			note.className = "admin-users-note";
			note.textContent = "This account is locked.";
			buttons.appendChild(note);
		} else {
			const save = document.createElement("button");
			save.className = "button";
			save.type = "submit";
			save.textContent = "Save user";
			buttons.appendChild(save);
			const reset = document.createElement("button");
			reset.className = "button secondary-button";
			reset.type = "submit";
			reset.textContent = "Reset password and email user";
			reset.addEventListener("click", event => {
				if (!window.confirm("Send a temporary password to " + user.email + "?")) {
					event.preventDefault();
					return;
				}
				action.value = "reset-password";
			});
			buttons.appendChild(reset);
			const remove = document.createElement("button");
			remove.className = "button secondary-button";
			remove.type = "submit";
			remove.textContent = "Delete user";
			remove.addEventListener("click", event => {
				if (!window.confirm("Delete this user account? This cannot be undone.")) {
					event.preventDefault();
					return;
				}
				action.value = "delete";
				form.querySelectorAll(".admin-user-field input").forEach(input => input.disabled = true);
			});
			buttons.appendChild(remove);
		}
		form.appendChild(buttons);
		card.appendChild(form);
		return card;
	}

	function renderUsers() {
		const term = searchInput.value.trim().toLocaleLowerCase();
		const matchingUsers = users.filter(user => (user.fullName || "").toLocaleLowerCase().includes(term)
			|| (user.email || "").toLocaleLowerCase().includes(term));
		const pageCount = Math.max(1, Math.ceil(matchingUsers.length / pageSize));
		currentPage = Math.min(currentPage, pageCount);
		list.replaceChildren();
		if (!matchingUsers.length) {
			const empty = document.createElement("p");
			empty.className = "empty-catalogue";
			empty.textContent = users.length ? "No user accounts match this search." : "There are no user accounts.";
			list.appendChild(empty);
		}
		matchingUsers.slice((currentPage - 1) * pageSize, currentPage * pageSize)
			.forEach(user => list.appendChild(renderUser(user)));
		pagination.hidden = matchingUsers.length <= pageSize;
		previousPage.disabled = currentPage <= 1;
		nextPage.disabled = currentPage >= pageCount;
		pageLabel.textContent = "Page " + currentPage + " of " + pageCount + " (" + matchingUsers.length + " accounts)";
	}

	searchInput.addEventListener("input", () => { currentPage = 1; renderUsers(); });
	previousPage.addEventListener("click", () => { if (currentPage > 1) { currentPage--; renderUsers(); } });
	nextPage.addEventListener("click", () => { currentPage++; renderUsers(); });

	fetch("administrator-users", { credentials: "same-origin", cache: "no-store" })
		.then(response => {
			if (!response.ok) throw new Error("Could not load user accounts.");
			return response.json();
		})
		.then(data => {
			csrfToken = data.csrfToken || "";
			users = data.users || [];
			renderUsers();
		})
		.catch(() => {
			const error = document.createElement("p");
			error.className = "catalogue-error";
			error.textContent = "User accounts could not be loaded. Check the database setup and try again.";
			list.replaceChildren(error);
		});
})();
