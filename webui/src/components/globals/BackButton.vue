<template>
	<button class="btn back-button" aria-label="back" @click="$router.back()">
		<i class="material-icons">arrow_back</i>
	</button>
</template>

<style scoped>
.back-button {
	position: sticky;
	z-index: 10;
	top: 0;
	width: 42px;
	height: 42px;
	margin-bottom: 14px;
	padding: 0;
}
</style>
