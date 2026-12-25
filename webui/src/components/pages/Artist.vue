<template>
	<div class="fixed-footer">
		<header class="release-header">
			<img v-if="artistPicture" class="release-header__cover release-header__cover--round" :src="artistPicture" alt="" />
			<div class="release-header__text">
				<h1>{{ artistName }}</h1>
			</div>
			<button
				class="fab fab--big"
				aria-label="download"
				:title="$t('globals.download_hint')"
				:data-cm-link="downloadLink"
				@click.stop="sendAddToQueue(downloadLink)"
			>
				<i class="material-icons">file_download</i>
			</button>
		</header>

		<BaseTabs>
			<BaseTab
				v-for="(item, name) in artistReleases"
				:key="name"
				:class="{ active: currentTab === name }"
				@click="currentTab = name"
			>
				{{ $tc(`globals.listTabs.${name}`, 2) }}
			</BaseTab>
		</BaseTabs>

		<table class="table">
			<thead>
				<tr>
					<th
						v-for="data in head"
						:key="data.title"
						:style="{ width: data.width ? data.width : 'auto' }"
						class="uppercase-first-letter"
						:class="{
							'sort-asc': data.sortKey === sortKey && sortOrder == 'asc',
							'sort-desc': data.sortKey === sortKey && sortOrder == 'desc',
							sortable: data.sortKey,
							clickable: data.sortKey
						}"
						@click="data.sortKey ? sortBy(data.sortKey) : null"
					>
						<!-- Need to change this behaviour for translations -->
						{{ data.title }}
					</th>
				</tr>
			</thead>
			<tbody>
				<tr v-for="release in sortedData" :key="release.releaseID">
					<router-link
						custom
						v-slot="{ navigate }"
						class="clickable"
						:data-cm-link="release.releaseLink"
						:to="{ name: 'Album', params: { id: release.releaseID } }"
					>
						<td class="release-cell" @click="navigate" @keypress.enter="navigate" role="link">
							<img class="coverart" loading="lazy" decoding="async" :src="release.releaseCover" />
							<div>
								<span class="release-title">
									<i v-if="release.isReleaseExplicit" class="material-icons title-icon title-icon--explicit">explicit</i>
									{{ release.releaseTitle }}
									<i
										v-if="checkNewRelease(release.releaseDate)"
										class="material-icons title-icon title-icon--right title-icon--new"
									>
										fiber_new
									</i>
								</span>
								<span v-show="currentTab === 'all'" class="block secondary-text uppercase-first-letter">
									{{ $tc(`globals.listTabs.${release.releaseType}`) }}
								</span>
							</div>
						</td>
					</router-link>
					<td class="table__cell--small">{{ release.releaseDate }}</td>
					<td class="table__cell--small">{{ release.releaseTracksNumber }}</td>
					<td
						:data-cm-link="release.releaseLink"
						class="cursor-pointer table__cell--action"
						@click.stop="sendAddToQueue(release.releaseLink)"
					>
						<i class="material-icons row-download" :title="$t('globals.download_hint')">file_download</i>
					</td>
				</tr>
			</tbody>
		</table>
		<footer>
			<div style="flex-grow: 1;">
				<button :data-link="downloadLink+'/discography'" class="btn" @click.stop="sendAddToQueue(downloadLink)">
					{{ `${$t('globals.download', { thing: $t('globals.listTabs.discography') })}` }}
				</button>
			</div>
			<button :data-link="downloadLink+'/'+currentTab" class="btn btn-primary" @click.stop="sendAddToQueue(downloadLink+'/'+currentTab)">
				{{ `${$t('globals.download', { thing: $tc(`globals.listTabs.${currentTab}`, 2) })}` }}<i class="material-icons">file_download</i>
			</button>
		</footer>
	</div>
</template>

<script>
import { defineComponent, ref, unref, reactive, computed, toRefs } from '@vue/composition-api'
import { orderBy } from 'lodash-es'

import { BaseTabs, BaseTab } from '@/components/globals/BaseTabs'

import { sendAddToQueue } from '@/utils/downloads'
import { checkNewRelease } from '@/utils/dates'
import { formatArtistData, getArtistData } from '@/data/artist'
import { standardizeData } from '@/data/standardize'

export default defineComponent({
	components: {
		BaseTabs,
		BaseTab
	},
	setup(_, ctx) {
		const state = reactive({
			currentTab: '',
			sortKey: 'releaseDate',
			sortOrder: 'desc',
			artistReleases: {},
			artistName: '',
			artistPicture: '',
			currentRelease: computed(() => state.artistReleases[state.currentTab])
		})

		const artistID = computed(() => ctx.root.$router.currentRoute.params.id)
		const hasDataLoaded = ref(false)

		getArtistData(unref(artistID))
			.then(artistData => {
				hasDataLoaded.value = true

				const rawData = {
					data: [artistData],
					hasLoaded: unref(hasDataLoaded)
				}
				const {
					data: [{ artistName, artistPictureXL, artistReleases }]
				} = standardizeData(rawData, formatArtistData)

				Object.assign(state, {
					artistName,
					artistPicture: artistPictureXL,
					artistReleases,
					currentTab: Object.keys(artistReleases)[0]
				})
			})
			.catch(err => console.error(err))

		const sortedData = computed(() => {
			if (!unref(hasDataLoaded)) {
				return []
			}

			let sortKey = state.sortKey

			if (sortKey === 'releaseTracksNumber') {
				sortKey = o => Number(o.releaseTracksNumber)
			}

			return orderBy(state.currentRelease, sortKey, state.sortOrder)
		})

		return {
			...toRefs(state),
			downloadLink: computed(() => `https://www.deezer.com/artist/${unref(artistID)}`),
			sortedData,
			sendAddToQueue,
			checkNewRelease
		}
	},
	data() {
		const $t = this.$t.bind(this)
		const $tc = this.$tc.bind(this)

		return {
			head: [
				{ title: $tc('globals.listTabs.title', 1), sortKey: 'releaseTitle' },
				{ title: $t('globals.listTabs.releaseDate'), sortKey: 'releaseDate' },
				{ title: $tc('globals.listTabs.track', 2), sortKey: 'releaseTracksNumber' },
				// { title: '', width: '32px' }
				{ title: '', width: null }
			]
		}
	},
	methods: {
		sortBy(key) {
			if (key === this.sortKey) {
				this.sortOrder = this.sortOrder === 'asc' ? 'desc' : 'asc'
			} else {
				this.sortKey = key
				this.sortOrder = 'asc'
			}
		}
	}
})
</script>

<style scoped>
.release-cell {
	display: flex;
	align-items: center;
	gap: 12px;
}
.release-cell img {
	flex: none;
}
.release-title {
	display: flex;
	align-items: center;
	font-weight: 600;
}
</style>
