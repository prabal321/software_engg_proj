import '@testing-library/jest-dom';

if (!globalThis.localStorage || typeof globalThis.localStorage.setItem !== 'function') {
	const store = new Map();

	globalThis.localStorage = {
		getItem: (key) => (store.has(key) ? store.get(key) : null),
		setItem: (key, value) => {
			store.set(key, String(value));
		},
		removeItem: (key) => {
			store.delete(key);
		},
		clear: () => {
			store.clear();
		},
	};
}
