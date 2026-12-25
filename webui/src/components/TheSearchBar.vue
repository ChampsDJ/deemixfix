<template>
	<div id="search-wrapper">
		<header id="search" aria-label="searchbar" :class="{ showSearchButton }">
			<div v-if="!showSearchButton" class="search__icon">
				<i class="material-icons">search</i>
			</div>

			<input id="searchbar" ref="searchbar" class="w-full" autocomplete="off" type="search" name="searchbar" value=""
				:placeholder="$t('searchbar')" autofocus @keyup="keyPerformSearch($event)" />
			<!-- @keyup.enter.exact="onEnter"
				@keyup.ctrl.enter="onCTRLEnter" -->
			<a v-if="showSearchButton" href="#" class="searchButton" @contextmenu="rightClickPerformSearch"
				@click="clickPerformSearch"><i class="material-icons">search</i></a>
		</header>
	</div>
</template>

<script>
import { mapGetters } from 'vuex'
import { defineComponent, ref } from '@vue/composition-api'
import { isValidURL } from '@/utils/utils'
import { sendAddToQueue } from '@/utils/downloads'
import { fetchData } from '@/utils/api'
import EventBus from '@/utils/EventBus'

export default defineComponent({
	setup() {
		return {
			lastTextSearch: ref('')
		}
	},
	computed: {
		...mapGetters({
			showSearchButton: 'getShowSearchButton'
		})
	},
	created() {
		const focusSearchBar = keyEvent => {
			if (keyEvent.keyCode === 70 && keyEvent.ctrlKey) {
				keyEvent.preventDefault()
				this.$refs.searchbar.focus()
			}
		}

		const deleteSearchBarContent = keyEvent => {
			if (!(keyEvent.key === 'Backspace' && keyEvent.ctrlKey && keyEvent.shiftKey)) return

			this.$refs.searchbar.value = ''
			this.$refs.searchbar.focus()
		}

		document.addEventListener('keydown', focusSearchBar)
		document.addEventListener('keyup', deleteSearchBarContent)

		this.$on('hook:destroyed', () => {
			document.removeEventListener('keydown', focusSearchBar)
			document.removeEventListener('keyup', deleteSearchBarContent)
		})
	},
	methods: {
		async clickPerformSearch(ev) {
			ev.preventDefault()
			const term = this.$refs.searchbar.value
			const isEmptySearch = term === ''
			if (isEmptySearch) return

			await this.performSearch(term, false)
		},
		async rightClickPerformSearch(ev) {
			ev.preventDefault()
			ev.stopPropagation()
			const term = this.$refs.searchbar.value
			const isEmptySearch = term === ''
			if (isEmptySearch) return

			await this.performSearch(term, true)
		},
		async keyPerformSearch(keyEvent) {
			const isEnterPressed = keyEvent.keyCode === 13
			if (!isEnterPressed) return

			const term = this.$refs.searchbar.value
			const isEmptySearch = term === ''
			if (isEmptySearch) return

			const isCtrlPressed = keyEvent.ctrlKey
			await this.performSearch(term, isCtrlPressed)
		},
		async performSearch(term, modifierKey) {
			const isSearchingURL = isValidURL(term)
			const isShowingAnalyzer = this.$route.name === 'Link Analyzer'
			const isShowingSearch = this.$route.name === 'Search'
			const isSameAsLastSearch = term === this.lastTextSearch

			if (isSearchingURL) {
				if (modifierKey) {
					this.$root.$emit('ContextMenu:searchbar', term)
					return
				}

				if (isShowingAnalyzer) {
					try {
						const analyzedData = await fetchData('analyzeLink', { term })
						const isError = !!analyzedData.errorCode

						if (isError) {
							EventBus.$emit('analyze_notSupported', analyzedData)
							return
						}

						if (analyzedData.type === 'track') {
							EventBus.$emit('analyze_track', analyzedData)
						}

						if (analyzedData.type === 'album') {
							EventBus.$emit('analyze_album', analyzedData)
						}
						return
					} catch (error) {
						console.error(error)
						return
					}
				}

				// ? Open downloads tab maybe?
				sendAddToQueue(term)
			} else {
				// The user is searching a normal string
				if (isShowingSearch && isSameAsLastSearch) return

				/*
				isShowing 		isSame
				false 				false			Loading
				false 				true			Loading (because component Search is not loaded)
				true 					false			Loading
				true 					true			Never
				*/

				this.lastTextSearch = term
				await this.$router.push({
					name: 'Search',
					query: {
						term
					}
				})
			}
		}
	}
})
</script>

<style>
#search {
	display: flex;
	align-items: center;
	height: 48px;
	margin: 18px 48px 0 28px;
	padding: 0 14px 0 16px;
	border: 1px solid var(--line);
	border-radius: 99px;
	background: var(--panel);
}
#search:hover {
	border-color: var(--ink-faint);
}
#search:focus-within {
	border-color: var(--link);
}

#search .search__icon {
	display: flex;
	color: var(--ink-faint);
}

#search #searchbar {
	height: 100%;
	padding: 0 12px;
	border: 0;
	background: none;
	color: var(--ink);
	font: 16px var(--font-body);
}
#search #searchbar::placeholder {
	color: var(--ink-faint);
	opacity: 1;
}
#search #searchbar:focus {
	outline: none;
}

#search #searchbar::-webkit-search-cancel-button {
	width: 22px;
	height: 22px;
	background-color: var(--ink-soft);
	cursor: pointer;
	-webkit-appearance: none;
	-webkit-mask: url("data:image/svg+xml;charset=utf8,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'%3E%3Cpath d='M19 6.4 17.6 5 12 10.6 6.4 5 5 6.4 10.6 12 5 17.6 6.4 19 12 13.4 17.6 19 19 17.6 13.4 12z'/%3E%3C/svg%3E") center / contain no-repeat;
}

#search .searchButton {
	display: grid;
	flex: none;
	place-items: center;
	width: 48px;
	height: 36px;
	border-radius: 99px;
	background: var(--accent);
	color: var(--on-accent);
	text-decoration: none;
}
#search.showSearchButton {
	padding-right: 5px;
}
</style>
