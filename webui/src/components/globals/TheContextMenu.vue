<template>
	<div v-show="menuOpen" ref="contextMenu" class="context-menu" :style="{ top: yPos, left: xPos }">
		<button
			v-for="option of sortedOptions"
			v-show="option.show"
			:key="option.label"
			class="menu-option"
			@click.prevent="option.action"
		>
			<span class="menu-option__text">{{ option.label }}</span>
		</button>
	</div>
</template>

<script>
import { sendAddToQueue } from '@/utils/downloads'
import { generatePath, copyToClipboard } from '@/utils/utils'
import { downloadQualities } from '@/data/qualities'

export default {
	data() {
		return {
			menuOpen: false,
			xPos: 0,
			yPos: 0,
			deezerHref: '',
			generalHref: '',
			imgSrc: ''
		}
	},
	computed: {
		options() {
			// In the action property:
			// Use arrow functions to keep the Vue instance in 'this'
			// Use normal functions to keep the object instance in 'this'
			const options = {
				cut: {
					label: this.$t('globals.cut'),
					show: false,
					position: 1,
					action: () => {
						document.execCommand('Cut')
					}
				},
				copy: {
					label: this.$t('globals.copy'),
					show: false,
					position: 2,
					action: () => {
						document.execCommand('Copy')
					}
				},
				copyLink: {
					label: this.$t('globals.copyLink'),
					show: false,
					position: 3,
					action: () => {
						copyToClipboard(this.generalHref)
					}
				},
				copyImageLink: {
					label: this.$t('globals.copyImageLink'),
					show: false,
					position: 4,
					action: () => {
						copyToClipboard(this.imgSrc)
					}
				},
				copyDeezerLink: {
					label: this.$t('globals.copyDeezerLink'),
					show: false,
					position: 5,
					action: () => {
						copyToClipboard(this.deezerHref)
					}
				},
				paste: {
					label: this.$t('globals.paste'),
					show: false,
					position: 6,
					action: () => {
						// Paste does not always work
						if ('clipboard' in navigator) {
							navigator.clipboard.readText().then(text => {
								document.execCommand('insertText', undefined, text)
							})
						} else {
							document.execCommand('paste')
						}
					}
				}
			}

			const nextValuePosition = Object.values(options).length + 1

			downloadQualities.forEach((quality, index) => {
				options[quality.objName] = {
					label: `${this.$t('globals.download', { thing: quality.label })}`,
					show: false,
					position: nextValuePosition + index,
					action: sendAddToQueue.bind(null, this.deezerHref, quality.value)
				}
			})

			return options
		},
		/**
		 * This computed property is used for rendering the options in the wanted order
		 * while keeping the options computed property an Object to make the properties
		 * accessible via property name (es this.options.copyLink)
		 *
		 * @return	{object[]}	Options in order according to position property
		 */
		sortedOptions() {
			return Object.values(this.options).sort((first, second) => {
				return first.position < second.position ? -1 : 1
			})
		}
	},
	mounted() {
		this.$root.$on('ContextMenu:searchbar', this.showSearchbarMenu)
		document.body.addEventListener('contextmenu', this.showMenu)
		document.body.addEventListener('click', this.hideMenu)
	},
	methods: {
		showSearchbarMenu(url) {
			const searchbar = document.getElementById('searchbar')
			searchbar.dataset.cmLink = url
			const contextMenuEvent = {
				pageX: 115,
				pageY: 57,
				target: searchbar,
				dummy: true
			}
			this.showMenu(contextMenuEvent)
			delete searchbar.dataset.cmLink
		},
		showMenu(contextMenuEvent) {
			const { pageX, pageY, target: elementClicked } = contextMenuEvent
			const path = generatePath(elementClicked)
			let deezerLink = null
			let isLinkOnly = false

			// Searching for the first element with a data-link attribute
			// let deezerLink = this.searchForDataLink(...)
			for (let i = 0; i < path.length; i++) {
				if (path[i] == document) break

				if (path[i].matches('[data-link]')) {
					deezerLink = path[i].dataset.link
					break
				}

				if (path[i].matches('[data-cm-link]')) {
					deezerLink = path[i].dataset.cmLink
					break
				}

				if (path[i].matches('[data-link-only]')) {
					deezerLink = path[i].dataset.linkOnly
					isLinkOnly = true
					break
				}
			}

			const isLink = elementClicked.matches('a')
			const isImage = elementClicked.matches('img')
			const isSearchbar = elementClicked.matches('input#searchbar')
			const hasDeezerLink = !!deezerLink

			if (!isLink && !isImage && !hasDeezerLink) return

			if (!contextMenuEvent.dummy) contextMenuEvent.preventDefault()
			this.menuOpen = true
			this.positionMenu(pageX, pageY)

			if (isLink) {
				// Show 'Copy Link' option
				this.generalHref = elementClicked.href
				this.options.copyLink.show = true
			}

			if (isImage) {
				// Show 'Copy Image Link' option
				this.imgSrc = elementClicked.src
				this.options.copyImageLink.show = true
			}

			if (deezerLink) {
				// Show 'Copy Deezer Link' option
				this.deezerHref = deezerLink
				this.showDeezerOptions(isSearchbar, isLinkOnly)
			}
		},
		hideMenu() {
			if (!this.menuOpen) return

			// Finish all operations before closing (may be not necessary)
			this.$nextTick()
				.then(() => {
					this.menuOpen = false

					this.options.copyLink.show = false
					this.options.copyDeezerLink.show = false
					this.options.copyImageLink.show = false

					downloadQualities.forEach(quality => {
						this.options[quality.objName].show = false
					})
				})
				.catch(err => {
					console.error(err)
				})
		},
		positionMenu(newX, newY) {
			this.xPos = `${newX}px`
			this.yPos = `${newY}px`

			this.$nextTick().then(() => {
				const { innerHeight, innerWidth } = window
				const menuXOffest = newX + this.$refs.contextMenu.getBoundingClientRect().width
				const menuYOffest = newY + this.$refs.contextMenu.getBoundingClientRect().height

				if (menuXOffest > innerWidth) {
					const difference = menuXOffest - innerWidth + 15
					this.xPos = `${newX - difference}px`
				}

				if (menuYOffest > innerHeight) {
					const difference = menuYOffest - innerHeight + 15
					this.yPos = `${newY - difference}px`
				}
			})
		},
		showDeezerOptions(isSearchbar, isLinkOnly) {
			if (!isSearchbar) this.options.copyDeezerLink.show = true

			if (!isLinkOnly) downloadQualities.forEach(quality => {
				this.options[quality.objName].show = true
			})
		}
	}
}
</script>

<style scoped>
.context-menu {
	position: absolute;
	z-index: 10000;
	top: 0;
	left: 0;
	min-width: 200px;
	padding: 6px;
	border: 1px solid var(--line);
	border-radius: 14px;
	background: var(--panel-2);
	box-shadow: 0 12px 30px rgba(0, 0, 0, 0.35);
}

.menu-option {
	display: block;
	width: 100%;
	padding: 8px 12px;
	border: 0;
	border-radius: 9px;
	background: none;
	color: var(--ink);
	font: 14.5px/1.3 var(--font-body);
	text-align: left;
	cursor: pointer;
}
.menu-option:hover,
.menu-option:focus-visible {
	background: var(--panel-3);
	outline: none;
}
.menu-option__text {
	text-transform: capitalize;
}
</style>
