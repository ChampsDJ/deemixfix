<template>
	<div v-show="open" id="modal_quality" ref="modal" class="smallmodal" @click="tryToDownloadTrack($event)">
		<div class="smallmodal-content">
			<button class="btn btn-primary quality-button" data-quality-value="9">
				{{ $t('globals.download', { thing: 'FLAC' }) }}
			</button>
			<button class="btn btn-primary quality-button" data-quality-value="3">
				{{ $t('globals.download', { thing: 'MP3 320kbps' }) }}
			</button>
			<button class="btn btn-primary quality-button" data-quality-value="1">
				{{ $t('globals.download', { thing: 'MP3 128kbps' }) }}
			</button>
			<button class="btn btn-primary quality-button" data-quality-value="15">
				{{ $t('globals.download', { thing: '360 Reality Audio [HQ]' }) }}
			</button>
			<button class="btn btn-primary quality-button" data-quality-value="14">
				{{ $t('globals.download', { thing: '360 Reality Audio [MQ]' }) }}
			</button>
			<button class="btn btn-primary quality-button" data-quality-value="13">
				{{ $t('globals.download', { thing: '360 Reality Audio [LQ]' }) }}
			</button>
		</div>
	</div>
</template>

<script>
import { sendAddToQueue } from '@/utils/downloads'

export default {
	data: () => ({
		open: false,
		url: ''
	}),
	mounted() {
		this.$root.$on('QualityModal:open', this.openModal)
		this.$refs.modal.addEventListener('webkitAnimationEnd', this.handleAnimationEnd)
	},
	methods: {
		tryToDownloadTrack(event) {
			const { target } = event

			this.$refs.modal.classList.add('animated', 'fadeOut')

			// If true, the click did not happen on a button but outside
			if (!target.matches('.quality-button')) return

			sendAddToQueue(this.url, target.dataset.qualityValue)
		},
		openModal(link) {
			this.url = link
			this.open = true
			this.$refs.modal.classList.add('animated', 'fadeIn')
		},
		handleAnimationEnd(event) {
			const { animationName } = event

			this.$refs.modal.classList.remove('animated', animationName)

			if (animationName === 'fadeIn') return

			this.open = false
		}
	}
}
</script>

<style>
.smallmodal {
	position: fixed;
	z-index: 1250;
	inset: 0;
	display: grid;
	overflow: auto;
	background-color: rgba(0, 0, 0, 0.55);
	place-items: center;
}
.smallmodal.animated {
	animation-duration: 0.15s;
}
.smallmodal.fadeIn {
	animation-name: fadeIn;
}
.smallmodal.fadeOut {
	animation-name: fadeOut;
}
@keyframes fadeIn {
	from {
		opacity: 0;
	}
}
@keyframes fadeOut {
	to {
		opacity: 0;
	}
}

.smallmodal-content {
	display: grid;
	gap: 10px;
	width: min(360px, 90vw);
	padding: 20px;
	border: 1px solid var(--line);
	border-radius: var(--radius);
	background: var(--panel);
}
</style>
