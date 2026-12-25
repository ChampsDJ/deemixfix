<template>
	<div class="cover-container" :class="{ 'cover-container--circle': isCircle }">
		<img aria-hidden="true" class="coverart" loading="lazy" decoding="async" :src="cover" />

		<button
			aria-label="download"
			:data-link="link"
			class="fab download_overlay"
			:title="$t('globals.download_hint')"
			v-on="$listeners"
		>
			<i class="material-icons">file_download</i>
		</button>
	</div>
</template>

<script>
export default {
	inheritAttrs: false,
	props: {
		cover: {
			type: String,
			required: true
		},
		isRounded: {
			type: Boolean,
			required: false
		},
		isCircle: {
			type: Boolean,
			required: false
		},
		link: {
			type: String,
			required: true
		}
	}
}
</script>

<style scoped>
.cover-container {
	position: relative;
	margin-bottom: 9px;
}
.cover-container .coverart {
	display: block;
	width: 100%;
	border-radius: var(--radius);
	aspect-ratio: 1;
	object-fit: cover;
}
.cover-container--circle .coverart {
	border-radius: 50%;
}
.cover-container .download_overlay {
	position: absolute;
	right: 10px;
	bottom: 10px;
	box-shadow: 0 3px 10px rgba(0, 0, 0, 0.4);
	opacity: 0;
}
.cover-container:hover .download_overlay,
.cover-container .download_overlay:focus {
	opacity: 1;
}
</style>
