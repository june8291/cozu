(() => {
	const container = document.getElementById("featured-products");
	const showcase = document.getElementById("featured-showcase");
	let filterLevels = [];

	function el(tag, className, text) {
		const node = document.createElement(tag);
		if (className) node.className = className;
		if (text !== undefined) node.textContent = text;
		return node;
	}

	function productLink(product) {
		return "product.html?productId=" + encodeURIComponent(product.id);
	}

	function imageSlider(product, urls) {
		const slider = el("div", "image-slider featured-product-picture");
		const link = el("a", "featured-product-image-link");
		link.href = productLink(product);
		const image = el("img", "image-slider-picture featured-product-image");
		image.alt = product.name;
		image.loading = "lazy";
		link.appendChild(image);
		const controls = el("div", "image-slider-controls");
		const previous = el("button", "image-slider-arrow", "‹");
		previous.type = "button";
		previous.setAttribute("aria-label", "Previous product image");
		const count = el("span", "image-slider-count");
		const next = el("button", "image-slider-arrow", "›");
		next.type = "button";
		next.setAttribute("aria-label", "Next product image");
		let current = 0;
		const show = () => {
			image.src = urls[current];
			count.textContent = (current + 1) + " / " + urls.length;
			previous.disabled = urls.length < 2;
			next.disabled = urls.length < 2;
		};
		previous.addEventListener("click", () => {
			current = (current + urls.length - 1) % urls.length;
			show();
		});
		next.addEventListener("click", () => {
			current = (current + 1) % urls.length;
			show();
		});
		controls.append(previous, count, next);
		slider.append(link, controls);
		show();
		return slider;
	}

	function renderProduct(product) {
		const article = el("article", "featured-product");
		const description = el("div", "featured-product-description");
		const category = filterLevels.find(item => item.key === product.category);
		const style = category?.styles.find(item => item.key === product.style);
		description.appendChild(el("span", "eyebrow", (category?.name || product.category) + " / " + (style?.name || product.style)));

		const title = el("h2");
		const titleLink = el("a", "featured-product-link", product.name);
		titleLink.href = productLink(product);
		title.appendChild(titleLink);
		description.appendChild(title);
		description.appendChild(el("p", "", product.footwearFunction));
		description.appendChild(el("p", "", "Materials: " + product.materials));
		const button = el("a", "shop-button", "View product details");
		button.href = productLink(product);
		description.appendChild(button);
		const pictureUrls = product.pictureUrls || (product.pictureUrl ? [product.pictureUrl] : []);
		if (pictureUrls.length) {
			article.appendChild(imageSlider(product, pictureUrls));
		} else {
			article.appendChild(el("div", "featured-product-picture featured-product-placeholder", "COZU"));
		}
		article.appendChild(description);
		return article;
	}

	fetch("products", { credentials: "same-origin", cache: "no-store" })
		.then(response => {
			if (!response.ok) throw new Error("Featured products unavailable");
			return response.json();
		})
		.then(data => {
			filterLevels = data.filterLevels || [];
			const products = data.featuredProducts || [];
			container.replaceChildren();
			if (!products.length) {
				showcase.hidden = true;
				return;
			}
			showcase.hidden = false;
			products.forEach(product => container.appendChild(renderProduct(product)));
		})
		.catch(() => {
			showcase.hidden = true;
		});
})();
