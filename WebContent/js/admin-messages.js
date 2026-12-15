(() => {
	const list = document.getElementById("admin-messages-list");
	const messageStatus = document.getElementById("messages-status");
	const emailStatus = document.getElementById("email-settings-status");
	const emailForm = document.getElementById("notification-email-form");
	const emailInput = document.getElementById("notification-email");
	const saveButton = document.getElementById("save-message-statuses");
	const sendButton = document.getElementById("send-selected-messages");
	const pagination = document.getElementById("admin-messages-pagination");
	const previousPage = document.getElementById("admin-messages-previous");
	const nextPage = document.getElementById("admin-messages-next");
	const pageLabel = document.getElementById("admin-messages-page");
	if (!list || !messageStatus || !emailStatus || !emailForm || !emailInput || !saveButton || !sendButton) return;

	let csrfToken = "";
	let messages = [];
	let currentPage = 1;
	const pageSize = 10;
	const processedStates = new Map();
	const selectedMessages = new Set();
	const sendButtonLabel = sendButton.textContent;

	function updateSendButtonLabel() {
		sendButton.textContent = selectedMessages.size
			? sendButtonLabel + " (" + selectedMessages.size + ")"
			: sendButtonLabel;
	}

	function showStatus(target, message, isError = false) {
		target.textContent = message;
		target.hidden = !message;
		target.classList.toggle("catalogue-error", isError);
	}

	function checkbox(labelText, className, checked, idValue) {
		const label = document.createElement("label");
		label.className = "admin-message-checkbox";
		const input = document.createElement("input");
		input.type = "checkbox";
		input.className = className;
		input.checked = checked;
		input.dataset.messageId = String(idValue);
		label.append(input, document.createTextNode(labelText));
		return label;
	}

	function renderMessage(message) {
		const card = document.createElement("article");
		card.className = "admin-message-card";
		const heading = document.createElement("div");
		heading.className = "admin-message-heading";
		const title = document.createElement("h4");
		title.textContent = message.companyName + " — " + message.name;
		const time = document.createElement("time");
		time.dateTime = message.createdAt;
		const received = new Date(message.createdAt.replace(" ", "T"));
		time.textContent = Number.isNaN(received.getTime()) ? message.createdAt
			: new Intl.DateTimeFormat(undefined, { dateStyle: "medium", timeStyle: "short" }).format(received);
		heading.append(title, time);
		const contact = document.createElement("p");
		contact.className = "admin-message-contact";
		contact.textContent = [message.email, "Contact: " + message.contactNo, "Mobile: " + message.mobileNo].join(" · ");
		const body = document.createElement("p");
		body.className = "admin-message-body";
		body.textContent = message.message;
		const controls = document.createElement("div");
		controls.className = "admin-message-controls";
		controls.append(
			checkbox("Processed", "processed-message-checkbox", processedStates.get(String(message.id)), message.id),
			checkbox("Select to email", "send-message-checkbox", selectedMessages.has(String(message.id)), message.id)
		);
		controls.querySelector(".processed-message-checkbox").addEventListener("change", event => {
			processedStates.set(String(message.id), event.currentTarget.checked);
		});
		controls.querySelector(".send-message-checkbox").addEventListener("change", event => {
			if (event.currentTarget.checked) selectedMessages.add(String(message.id));
			else selectedMessages.delete(String(message.id));
			updateSendButtonLabel();
		});
		card.append(heading, contact, body, controls);
		return card;
	}

	function renderMessages() {
		const pageCount = Math.max(1, Math.ceil(messages.length / pageSize));
		currentPage = Math.min(currentPage, pageCount);
		list.replaceChildren();
		if (!messages.length) {
			const empty = document.createElement("p");
			empty.className = "empty-catalogue";
			empty.textContent = "There are no public messages yet.";
			list.appendChild(empty);
		}
		messages.slice((currentPage - 1) * pageSize, currentPage * pageSize)
			.forEach(message => list.appendChild(renderMessage(message)));
		pagination.hidden = messages.length <= pageSize;
		previousPage.disabled = currentPage <= 1;
		nextPage.disabled = currentPage >= pageCount;
		pageLabel.textContent = "Page " + currentPage + " of " + pageCount + " (" + messages.length + " messages)";
	}

	previousPage.addEventListener("click", () => { if (currentPage > 1) { currentPage--; renderMessages(); } });
	nextPage.addEventListener("click", () => { currentPage++; renderMessages(); });

	function post(parameters) {
		parameters.set("csrfToken", csrfToken);
		return fetch("administrator-messages", {
			method: "POST",
			credentials: "same-origin",
			cache: "no-store",
			headers: { "Content-Type": "application/x-www-form-urlencoded;charset=UTF-8" },
			body: parameters.toString()
		}).then(async response => {
			const data = await response.json();
			if (!response.ok) throw new Error(data.message || "The request could not be completed.");
			return data;
		});
	}

	saveButton.addEventListener("click", () => {
		const parameters = new URLSearchParams({ action: "save-processed" });
		if (!messages.length) {
			showStatus(messageStatus, "There are no messages to update.", true);
			return;
		}
		messages.forEach(message => {
			parameters.append("id", String(message.id));
			parameters.append("processed", String(processedStates.get(String(message.id))));
		});
		post(parameters).then(data => showStatus(messageStatus, data.message))
			.catch(error => showStatus(messageStatus, error.message, true));
	});

	sendButton.addEventListener("click", () => {
		if (!selectedMessages.size) {
			showStatus(messageStatus, "Select at least one message to email.", true);
			return;
		}
		const parameters = new URLSearchParams({ action: "send-selected" });
		selectedMessages.forEach(id => parameters.append("id", id));
		sendButton.disabled = true;
		post(parameters).then(data => {
			showStatus(messageStatus, data.message);
			selectedMessages.clear();
			updateSendButtonLabel();
			renderMessages();
		})
			.catch(error => showStatus(messageStatus, error.message, true))
			.finally(() => sendButton.disabled = false);
	});

	emailForm.addEventListener("submit", event => {
		event.preventDefault();
		const parameters = new URLSearchParams({
			action: "update-email",
			recipientEmail: emailInput.value.trim()
		});
		post(parameters).then(data => showStatus(emailStatus, data.message))
			.catch(error => showStatus(emailStatus, error.message, true));
	});

	fetch("administrator-messages", { credentials: "same-origin", cache: "no-store" })
		.then(async response => {
			if (!response.ok) throw new Error("Messages and email settings could not be loaded. Check database setup.");
			return response.json();
		})
		.then(data => {
			csrfToken = data.csrfToken || "";
			emailInput.value = data.recipientEmail || "";
			messages = data.messages || [];
			messages.forEach(message => processedStates.set(String(message.id), Boolean(message.processed)));
			renderMessages();
		})
		.catch(error => {
			const message = document.createElement("p");
			message.className = "catalogue-error";
			message.textContent = error.message;
			list.replaceChildren(message);
		});
})();
