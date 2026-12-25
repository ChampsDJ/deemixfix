<template>
	<BaseAccordion class="template-variables">
		<template #title>
			<slot name="title"></slot>
		</template>

		<div class="template-variables__list">
			<span
				v-for="(templateVariable, i) in templateVariables"
				:key="i"
				class="template-variables__item"
				@click="$emit('variable-click', templateVariable)"
			>
				{{ templateVariable }}
			</span>
		</div>
	</BaseAccordion>
</template>

<script>
import BaseAccordion from '@/components/globals/BaseAccordion.vue'

export default {
	components: { BaseAccordion },
	props: {
		templateVariables: {
			type: Array,
			required: true
		}
	}
}
</script>

<style>
.template-variables {
	margin-top: 8px;
	color: var(--link);
}
.template-variables__list {
	display: flex;
	flex-wrap: wrap;
	gap: 6px;
	margin-top: 10px;
}
.template-variables__item {
	padding: 4px 10px;
	border: 1px solid var(--line);
	border-radius: 99px;
	background: var(--panel-2);
	color: var(--ink);
	font-size: 13.5px;
	cursor: pointer;
}
.template-variables__item:hover {
	border-color: var(--link);
}
</style>
