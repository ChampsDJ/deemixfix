<template>
	<div class="download-object" :data-link-only="generateLink">
		<div class="download-cover">
			<img class="coverart" loading="lazy" decoding="async" :src="queueItem.cover" :alt="`Cover ${queueItem.title}`" />
			<span v-if="showTags" class="tag">{{ bitrateText }}</span>
		</div>

		<div class="download-info-data">
			<p class="download-line download-title" :title="queueItem.title">
				<i v-if="queueItem.explicit" class="material-icons explicit-icon">explicit</i>{{ queueItem.title }}
			</p>
			<p class="download-line download-artist">{{ queueItem.artist }}</p>
			<p class="download-status">
				{{ statusText }}
				<button v-if="hasFails" class="download-fails" @click="$emit('show-errors', queueItem)">
					{{ $t('queue.failed', { n: queueItem.failed }) }}
				</button>
			</p>
		</div>

		<span v-if="isLoading" class="circle-loader"></span>
		<button
			v-else-if="finishedWithFails || canCancel"
			class="queue_icon"
			:title="finishedWithFails ? $t('queue.retry') : $t('queue.cancel')"
			:aria-label="finishedWithFails ? $t('queue.retry') : $t('queue.cancel')"
			@click="onResultIconClick"
		>
			<i class="material-icons">{{ finishedWithFails ? 'refresh' : 'close' }}</i>
		</button>
		<i v-else-if="queueItem.status === 'download finished'" class="material-icons queue_done">check</i>
		<span v-else></span>

		<div class="progress"><div :class="barClass" :style="barStyle"></div></div>
	</div>
</template>

<script>
const possibleStates = ['converting', 'downloading', 'download finished', 'completed']

export default {
	props: {
		queueItem: {
			type: Object,
			default: () => ({})
		},
		showTags: Boolean
	},
	data() {
		return {
			isLoading: false
		}
	},
	computed: {
		hasFails() {
			return this.queueItem.failed >= 1
		},
		hasErrors() {
			return this.queueItem.errors.length >= 1
		},
		allFailed() {
			let allFailed = false

			if (this.queueItem.status === 'download finished') {
				allFailed = this.queueItem.size !== 0 && this.queueItem.failed === this.queueItem.size
			}

			return allFailed
		},
		finishedWithFails() {
			return this.queueItem.status === 'download finished' && (this.hasFails || this.hasErrors)
		},
		isDeterminateStatus() {
			return possibleStates.includes(this.queueItem.status)
		},
		barClass() {
			return {
				converting: this.queueItem.status === 'converting',
				indeterminate: !this.isDeterminateStatus,
				determinate: this.isDeterminateStatus
			}
		},
		barStyle() {
			let width = 0
			let backgroundColor = 'var(--accent)'

			if (this.queueItem.status === 'downloading') {
				width = this.queueItem.progress
			}

			if (this.queueItem.status === 'converting') {
				width = this.queueItem.conversion
				backgroundColor = 'var(--link)'
			}

			if (this.queueItem.status === 'download finished') {
				width = 100
				backgroundColor = 'var(--green)'
			}

			if (this.hasFails || this.hasErrors) backgroundColor = 'var(--amber)'
			if (this.allFailed) backgroundColor = 'var(--red)'

			return { transform: `scaleX(${width / 100})`, backgroundColor }
		},
		statusText() {
			const { status, size, conversion } = this.queueItem

			if (status === 'converting') return this.$t('queue.converting', { n: Math.round(conversion) })
			if (status === 'download finished' && !this.hasFails) return `${this.$t('queue.done')} · ${size}`

			const count = `${this.queueItem.downloaded + this.queueItem.failed}/${size}`
			return status ? count : `${this.$t('queue.waiting')} · ${count}`
		},
		canCancel() {
			// There is no cancelling while it converts
			return this.queueItem.status !== 'download finished' && this.queueItem.status !== 'converting'
		},
		generateLink() {
			switch (this.queueItem.type) {
				case "track":
					return `https://deezer.com/track/${this.queueItem.id}`
				case "album":
					return `https://deezer.com/album/${this.queueItem.id}`
				case "playlist":
					if (this.queueItem.id.endsWith("_top_track")) return `https://www.deezer.com/artist/${this.queueItem.id.slice(0, -10)}/top_track`
					return `https://deezer.com/playlist/${this.queueItem.id}`
				case "spotify_playlist":
					return `https://open.spotify.com/playlist/${this.queueItem.id}`
				default:
					return ""
			}
		},
		bitrateText() {
			switch (parseInt(this.queueItem.bitrate)) {
				case 9: return "FLAC";
				case 3: return "320";
				case 1: return "128";
				case 15: return "360HQ";
				case 14: return "360MQ";
				case 13: return "360LQ";
				default: return "MISC";
			}
		}
	},
	methods: {
		onResultIconClick() {
			if (this.isDeterminateStatus) {
				if (this.finishedWithFails) {
					this.$emit('retry-download', this.queueItem.uuid)
				}

				if (this.queueItem.status === 'downloading') {
					this.isLoading = true
					this.$emit('remove-item', this.queueItem.uuid)
				}
			} else {
				this.isLoading = true
				this.$emit('remove-item', this.queueItem.uuid)
			}
		}
	}
}
</script>

<style>
.download-object {
	display: grid;
	flex: none;
	grid-template-columns: 54px minmax(0, 1fr) 34px;
	align-items: center;
	gap: 10px 12px;
	padding: 11px 12px;
	border: 1px solid var(--line);
	border-radius: var(--radius);
	background: var(--panel-2);
}
.download-cover {
	position: relative;
}
.download-cover img {
	display: block;
	width: 54px;
	height: 54px;
	border-radius: 8px;
	object-fit: cover;
}
.download-cover .tag {
	position: absolute;
	right: 2px;
	bottom: 2px;
	padding: 0 4px;
	font-size: 10px;
}
.download-line {
	overflow: hidden;
	text-overflow: ellipsis;
	white-space: nowrap;
}
.download-title {
	font-weight: 600;
}
.download-artist,
.download-status {
	color: var(--ink-faint);
	font-size: 13px;
	font-variant-numeric: tabular-nums;
}
.explicit-icon {
	margin-right: 4px;
	color: var(--ink-faint);
	font-size: 16px;
	vertical-align: -3px;
}
.download-fails {
	border: 0;
	background: none;
	color: var(--red);
	font: inherit;
	text-decoration: underline;
	cursor: pointer;
}
.queue_icon {
	display: grid;
	width: 34px;
	height: 34px;
	border: 0;
	border-radius: 50%;
	background: none;
	color: var(--ink-soft);
	cursor: pointer;
	place-items: center;
}
.queue_icon:hover {
	background: var(--panel-3);
	color: var(--ink);
}
.download-object > .circle-loader {
	justify-self: center;
}
.queue_done {
	color: var(--green);
	justify-self: center;
}

#download_list.slim .download-object {
	grid-template-columns: minmax(0, 1fr) 34px;
	gap: 6px 10px;
	padding: 7px 10px;
}
#download_list.slim .download-cover,
#download_list.slim .download-artist {
	display: none;
}

.progress {
	height: 6px;
	overflow: hidden;
	border-radius: 6px;
	background: var(--panel-3);
	grid-column: 1 / -1;
}
.progress > div {
	width: 100%;
	height: 100%;
	border-radius: 6px;
	transform-origin: left;
}
.progress .determinate {
	transition: transform 0.3s linear;
}
.progress .indeterminate {
	animation: queue-waiting 1.6s ease-in-out infinite;
	opacity: 0.6;
}
@keyframes queue-waiting {
	from {
		transform: translateX(-100%) scaleX(0.4);
	}
	to {
		transform: translateX(100%) scaleX(0.4);
	}
}
</style>
