<template>
	<section>
		<ResultsError v-if="viewInfo.ERROR" :error="viewInfo.ERROR"></ResultsError>
		<div v-else-if="!thereAreResults">
			<h1 class="text-center">{{ $t('search.noResults') }}</h1>
		</div>

		<template v-else>
			<section v-for="section in viewInfo.ORDER" :key="section">
				<template v-if="checkSectionResults(section)">
					<div class="section-head">
						<h2 class="capitalize">{{ $tc(`globals.listTabs.${section.toLowerCase()}`, 2) }}</h2>
						<button v-if="section !== 'TOP_RESULT'" class="link-button" @click="$emit('change-search-tab', section)">
							{{ $t('globals.seeAll') }}
						</button>
					</div>

					<TopResult
						v-if="section === 'TOP_RESULT'"
						:info="viewInfo.TOP_RESULT[0]"
						@add-to-queue="$emit('add-to-queue', $event)"
					/>

					<ResultsTracks
						v-else-if="section === 'TRACK'"
						class="panel"
						:view-info="standardizeData(viewInfo.TRACK, formatSingleTrack)"
						@add-to-queue="$emit('add-to-queue', $event)"
					/>

					<ResultsAlbums
						v-else-if="section === 'ALBUM'"
						:view-info="standardizeData(viewInfo.ALBUM, formatAlbums)"
						@add-to-queue="$emit('add-to-queue', $event)"
					/>

					<ResultsPlaylists
						v-else-if="section === 'PLAYLIST'"
						:view-info="standardizeData(viewInfo.PLAYLIST, formatPlaylist)"
						@add-to-queue="$emit('add-to-queue', $event)"
					/>

					<ResultsArtists
						v-else-if="section === 'ARTIST'"
						:view-info="standardizeData(viewInfo.ARTIST, formatArtist)"
						@add-to-queue="$emit('add-to-queue', $event)"
					/>
				</template>
			</section>
		</template>
	</section>
</template>

<script>
import { convertDuration } from '@/utils/utils'
import { upperCaseFirstLowerCaseRest } from '@/utils/texts'
import TopResult from '@/components/search/TopResult.vue'
import ResultsTracks from '@/components/search/ResultsTracks.vue'
import ResultsAlbums from '@/components/search/ResultsAlbums.vue'
import ResultsArtists from '@/components/search/ResultsArtists.vue'
import ResultsPlaylists from '@/components/search/ResultsPlaylists.vue'
import ResultsError from '@/components/search/ResultsError.vue'

import { formatSingleTrack, formatAlbums, formatArtist, formatPlaylist } from '@/data/search'
import { standardizeData } from '@/data/standardize'

export default {
	components: {
		TopResult,
		ResultsTracks,
		ResultsAlbums,
		ResultsArtists,
		ResultsPlaylists,
		ResultsError
	},
	props: {
		viewInfo: {
			type: Object,
			required: true
		}
	},
	computed: {
		thereAreResults() {
			const areInfosLoaded = !!this.viewInfo

			if (!areInfosLoaded) {
				return false
			}

			const noResultsPresent = this.viewInfo.ORDER.every(section =>
				section === 'TOP_RESULT' ? this.viewInfo[section].length === 0 : this.viewInfo[section].data.length === 0
			)

			return !noResultsPresent
		}
	},
	methods: {
		convertDuration,
		upperCaseFirstLowerCaseRest,
		standardizeData,
		formatSingleTrack,
		formatAlbums,
		formatArtist,
		formatPlaylist,
		checkSectionResults(section) {
			if (section === 'TOP_RESULT') {
				return !!this.viewInfo.TOP_RESULT[0]
			} else {
				return !!this.viewInfo[section].data[0]
			}
		}
	}
}
</script>
