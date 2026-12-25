<template functional>
	<details :class="[data.staticClass]" :open="props.open" :style="data.staticStyle">
		<summary class="cursor-pointer">
			<slot name="title">Setting</slot>
		</summary>

		<div class="accordion-body">
			<slot name="default"></slot>
		</div>
	</details>
</template>

<script>
export default {
	props: {
		open: {
			type: Boolean,
			default: false
		}
	}
}
</script>
