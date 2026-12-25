<template>
	<div>
		<h1 class="page-title">{{ $t('charts.title') }} {{ country ? `- ${country}` : '' }}</h1>

		<div v-if="country">
			<p class="chart-actions">
				<button class="btn" @click="onChangeCountry">{{ $t('charts.changeCountry') }}</button>
				<button v-if="isLoggedIn" :data-link="'https://www.deezer.com/playlist/' + id" class="btn btn-primary"
					@click.stop="addToQueue">
					{{ $t('charts.download') }}
				</button>
				<router-link :to="{ name: 'Settings' }" v-else class="p3">{{ $t('toasts.loginNeededToDownload') }}</router-link>
			</p>
			<table class="table table--charts">
				<tbody>
					<tr v-for="(track, pos) in chart" :key="pos" class="track_row">
						<td class="table__cell--small">
							{{ pos + 1 }}
						</td>
						<td class="table__icon">
							<span :data-preview="track.preview" class="relative inline-block rounded cursor-pointer"
								@click="playPausePreview">
								<PreviewControls v-if="track.preview" />
								<img :src="track.album.cover_small" class="rounded coverart" loading="lazy" decoding="async" />
							</span>
						</td>
						<td class="table__cell--large">
							{{
								track.title +
								(track.title_version && track.title.indexOf(track.title_version) == -1 ? ' ' + track.title_version : '')
							}}
						</td>
						<router-link :to="{ name: 'Artist', params: { id: track.artist.id } }"
							class="table__cell table__cell--medium table__cell--center clickable" custom v-slot="{ navigate }">
							<td @click="navigate" @keypress.enter="navigate" role="link">{{ track.artist.name }}</td>
						</router-link>
						<router-link :to="{ name: 'Album', params: { id: track.album.id } }"
							class="table__cell--medium table__cell--center clickable" custom v-slot="{ navigate }">
							<td @click="navigate" @keypress.enter="navigate" role="link">{{ track.album.title }}</td>
						</router-link>
						<td class="table__cell--small table__cell--center">
							{{ convertDuration(track.duration) }}
						</td>
						<td v-if="isLoggedIn" :data-link="track.link" aria-label="download" class="cursor-pointer table__cell--action" role="button"
							@click.stop="addToQueue">
							<i class="material-icons row-download" :title="$t('globals.download_hint')">file_download</i>
						</td>
					</tr>
				</tbody>
			</table>
		</div>

		<div v-else class="release-grid">
			<div v-for="release in countries" :key="release.id" :aria-label="release.title" :data-id="release.id"
				:data-title="release.title" class="release clickable" role="button" tabindex="0" @click="getTrackList"
				@keyup.enter="getTrackList">
				<img :src="release.picture_medium" class="chart-cover coverart" loading="lazy" decoding="async" :alt="release.title" />
			</div>
		</div>
	</div>
</template>

<script>
import PreviewControls from '@/components/globals/PreviewControls.vue'
import { mapGetters } from 'vuex'
import { playPausePreview } from '@/components/globals/TheTrackPreview.vue'
import { sendAddToQueue } from '@/utils/downloads'
import { convertDuration } from '@/utils/utils'
import { getChartsData, getChartTracks } from '@/data/charts'

export default {
	components: {
		PreviewControls
	},
	data() {
		return {
			country: '',
			id: 0,
			countries: [],
			chart: []
		}
	},
	computed: {
		...mapGetters(['isLoggedIn']),
		worldwideRelease() {
			const worldwideRelease = this.countries.filter(country => {
				return country.title === 'Worldwide'
			})

			return worldwideRelease[0]
		}
	},
	watch: {
		id(newId) {
			const isActualChart = newId !== 0

			if (isActualChart) {
				this.setTracklist([])
				getChartTracks(newId).then(response => this.setTracklist(response.data))
			}
		}
	},
	async created() {
		// socket.on('setChartTracks', this.setTracklist)
		// this.$on('hook:destroyed', () => {
		// 	socket.off('setChartTracks')
		// })

		const { data: chartsData } = await getChartsData()
		this.initCharts(chartsData)
	},
	methods: {
		convertDuration,
		playPausePreview,
		addToQueue(e) {
			e.stopPropagation()
			sendAddToQueue(e.currentTarget.dataset.link)
		},
		getTrackList(event) {
			document.getElementById('content').scrollTo(0, 0)

			const {
				currentTarget: {
					dataset: { title, id }
				}
			} = event

			this.country = title
			localStorage.setItem('chart', this.country)
			this.id = id
		},
		setTracklist(data) {
			this.chart = data
		},
		onChangeCountry() {
			this.country = ''
			this.id = 0
		},
		initCharts(chartsData) {
			this.countries = chartsData
			this.country = localStorage.getItem('chart') || ''

			if (!this.country) return

			let i = 0
			for (; i < this.countries.length; i++) {
				if (this.countries[i].title === this.country) break
			}

			if (i !== this.countries.length) {
				this.id = this.countries[i].id
			} else {
				this.country = ''
				localStorage.setItem('chart', this.country)
			}
		}
	}
}
</script>

<style scoped>
.chart-actions {
	display: flex;
	flex-wrap: wrap;
	align-items: center;
	gap: 10px;
	margin-bottom: 18px;
}
.chart-cover {
	display: block;
	width: 100%;
	border-radius: var(--radius);
	aspect-ratio: 1;
}
.release:hover .chart-cover {
	filter: brightness(1.1);
}
</style>
