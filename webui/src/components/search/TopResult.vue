<template>
	<router-link
		custom
		v-slot="{ navigate }"
		:to="{ name: upperCaseFirstLowerCaseRest($attrs.info.type), params: { id: $attrs.info.id } }"
	>
		<div class="top-result panel" role="link" tabindex="0" @click="navigate" @keypress.enter="navigate">
			<CoverContainer
				class="top-result__cover"
				:is-circle="$attrs.info.type === 'artist'"
				:cover="$attrs.info.picture"
				:link="$attrs.info.link"
				@click.stop="$emit('add-to-queue', $event)"
			/>

			<div>
				<h1>{{ $attrs.info.title }}</h1>
				<p class="secondary-text">
					<span class="capitalize">{{ $tc(`globals.listTabs.${$attrs.info.type}`, 1) }}</span> · {{ fansNumber }}
				</p>
			</div>
		</div>
	</router-link>
</template>

<script>
import { upperCaseFirstLowerCaseRest } from '@/utils/texts'
import CoverContainer from '@/components/globals/CoverContainer.vue'

export default {
	components: {
		CoverContainer
	},
	computed: {
		fansNumber() {
			let number

			try {
				number = this.$n(this.$attrs.info.nb_fan)
			} catch (error) {
				number = this.$n(this.$attrs.info.nb_fan, { locale: 'en' })
			}

			return this.$attrs.info.type === 'artist'
				? this.$t('search.fans', { n: number })
				: this.$t('globals.by', { artist: this.$attrs.info.artist }) +
						' - ' +
						this.$tc('globals.listTabs.trackN', this.$attrs.info.nb_song)
		}
	},
	methods: {
		upperCaseFirstLowerCaseRest
	}
}
</script>

<style scoped>
.top-result {
	display: flex;
	align-items: center;
	gap: 20px;
	cursor: pointer;
}
.top-result:hover {
	border-color: var(--ink-faint);
}
.top-result__cover {
	flex: none;
	width: 130px;
	margin: 0;
}
</style>
