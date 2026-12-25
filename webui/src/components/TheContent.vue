<template>
	<main
		id="content"
		ref="content"
		aria-label="main content"
		@scroll="$route.name === 'Search' ? handleContentScroll($event) : null"
	>
		<div id="container">
			<BackButton v-if="showBackButton" />

			<!-- Each album or playlist you open is a page of its own: only the last few stay in memory -->
			<keep-alive :max="5">
				<router-view v-if="isTracklist" :key="$route.fullPath"></router-view>
			</keep-alive>

			<keep-alive>
				<router-view v-if="!isTracklist && !$route.meta.notKeepAlive" :key="$route.path"></router-view>
			</keep-alive>

			<router-view
				v-if="$route.meta.notKeepAlive"
				:key="$route.fullPath"
				:perform-scrolled-search="performScrolledSearch"
			></router-view>
		</div>
	</main>
</template>

<script>
import { debounce } from '@/utils/utils'
import BackButton from '@/components/globals/BackButton.vue'

export default {
	components: {
		BackButton
	},
	data: () => ({
		performScrolledSearch: false
	}),
	computed: {
		isTracklist() {
			return ['Tracklist', 'Album', 'Playlist', 'Spotify Playlist'].includes(this.$route.name)
		},
		showBackButton() {
			return ['Tracklist', 'Artist', 'Album', 'Playlist', 'Spotify Playlist'].includes(this.$route.name)
		}
	},
	mounted() {
		this.$router.beforeEach((_, __, next) => {
			this.$refs.content.scrollTo(0, 0)
			next()
		})
	},
	methods: {
		handleContentScroll: debounce(async function () {
			if (this.$refs.content.scrollTop + this.$refs.content.clientHeight < this.$refs.content.scrollHeight) return
			this.performScrolledSearch = true

			await this.$nextTick()

			this.performScrolledSearch = false
		}, 100)
	}
}
</script>

<style>
main {
	flex: 1;
	min-height: 0;
	margin-top: 14px;
	padding: 8px 38px 32px 28px;
	overflow-x: hidden;
	overflow-y: scroll;
}

#container {
	max-width: 1500px;
	margin: 0 auto;
}
</style>
