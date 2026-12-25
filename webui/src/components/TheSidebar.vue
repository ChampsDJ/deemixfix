<template>
	<aside id="sidebar" :class="{ 'slim-sidebar': isSlim }" aria-label="sidebar" role="navigation">
		<div class="deemix-icon-container" v-html="deemixIcon" />

		<router-link
			v-for="link in links"
			:key="link.name"
			:aria-label="link.ariaLabel"
			:title="isSlim ? $t(link.label) : null"
			:class="{ active: activeTablink === link.name, hidden: link.auth && !isLoggedIn, push: link.name === 'settings' }"
			:to="{ name: link.routerName }"
			class="main_tablinks"
			@click.native="activeTablink = link.name"
		>
			<i class="material-icons side_icon">{{ link.icon }}</i>
			<span v-if="!isSlim" class="main-tablinks-text">{{ $t(link.label) }}</span>
			<span v-if="link.name === 'about' && updateAvailable" id="update-notification"></span>
		</router-link>
	</aside>
</template>

<script>
import { computed, defineComponent, reactive, toRefs } from '@vue/composition-api'
import { links } from '@/data/sidebar'
import { mapGetters } from 'vuex'
import deemixIcon from '@/assets/deemix-icon.svg'

export default defineComponent({
	setup(_, ctx) {
		const activeTab = links.find(link => link.routerName === ctx.root.$route.name)

		const state = reactive({
			activeTablink: activeTab ? activeTab.name : 'home',
			links
		})

		/* === Add update notification near info === */
		const updateAvailable = computed(() => ctx.root.$store.state.appInfo.updateAvailable)

		ctx.root.$router.afterEach(to => {
			const linkInSidebar = state.links.find(link => link.routerName === to.name)

			if (!linkInSidebar) return

			state.activeTablink = linkInSidebar.name
		})

		return {
			...toRefs(state),
			deemixIcon,
			isSlim: computed(() => ctx.root.$store.getters.getSlimSidebar),
			updateAvailable
		}
	},
	computed: {
		...mapGetters(['isLoggedIn'])
	}
})
</script>

<style scoped>
#sidebar {
	display: flex;
	flex: none;
	flex-direction: column;
	gap: 6px;
	width: var(--sidebar-width);
	height: 100vh;
	padding: 16px 8px;
	overflow-y: auto;
	border-right: 1px solid var(--line);
	background: var(--panel);
}
#sidebar.slim-sidebar {
	width: 56px;
	padding: 14px 6px;
}

.deemix-icon-container {
	display: grid;
	flex: none;
	margin-bottom: 12px;
	place-content: center;
}
.deemix-icon-container /deep/ svg {
	width: 48px;
	height: 48px;
}
.slim-sidebar .deemix-icon-container /deep/ svg {
	width: 36px;
	height: 36px;
}

.main_tablinks {
	position: relative;
	display: flex;
	flex: none;
	flex-direction: column;
	align-items: center;
	gap: 3px;
	padding: 9px 2px;
	border-radius: 12px;
	color: var(--ink-soft);
	font-size: 12.5px;
	font-weight: 600;
	line-height: 1.15;
	text-align: center;
	text-decoration: none;
	text-transform: capitalize;
}
.main_tablinks.hidden {
	display: none;
}
.main_tablinks:hover {
	background: var(--panel-2);
	color: var(--ink);
}
.main_tablinks.active {
	background: var(--panel-3);
	color: var(--ink);
}
.main_tablinks.active .side_icon {
	color: var(--link);
}
.push {
	margin-top: auto;
}

#update-notification {
	position: absolute;
	top: 6px;
	right: 20px;
	width: 10px;
	height: 10px;
	border-radius: 50%;
	background: var(--accent);
}
.slim-sidebar #update-notification {
	right: 8px;
}
</style>
