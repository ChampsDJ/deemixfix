<template>
	<div id="about_tab">
		<h1 class="page-title capitalize">{{ $t('sidebar.about') }}</h1>

		<div class="app-status" :class="{ offline: !isOnline }">
			<span class="text-sm uppercase-first-letter">
				{{ $t(`about.appStatus.${isOnline ? 'online' : 'offline'}`) }}
			</span>
		</div>

		<ul>
			<li>
				{{ $t('about.updates.currentWebuiVersion') }}:
				<span>{{ __VER__ || $t('about.updates.versionNotAvailable') }}</span>
			</li>
			<li>
				{{ $t('about.updates.currentVersion') }}:
				<span>{{ current || $t('about.updates.versionNotAvailable') }}</span>
			</li>
			<li>{{ $t('about.updates.deemixVersion') }}: {{ deemixVersion }}</li>
		</ul>

		<div v-if="canUpdate" class="update">
			<button v-if="updateAvailable && canInstall" class="btn btn-primary" :disabled="isInstalling" @click="installUpdate">
				<i class="material-icons">browser_updated</i>{{ $t('about.updates.install') }}
			</button>
			<button v-else class="btn" :disabled="isChecking" @click="checkForUpdates">
				<i class="material-icons">sync</i>{{ $t('about.updates.check') }}
			</button>
			<p class="update__status" :class="{ 'update__status--error': updateError }" role="status">{{ updateStatus }}</p>
		</div>

		<ul>
			<li v-html="$t('about.usesLibrary')"></li>
			<li v-html="$t('about.thanks')"></li>
			<!-- 			<i18n path="about.upToDate.text" tag="li">
				<template #newsChannel>
					<a href="https://tg.deemix.app" target="_blank">{{ $t('about.upToDate.newsChannel') }}</a>
				</template>
			</i18n> -->
		</ul>

		<h2>Changelog</h2>
		<ul class="no-dots" style="font-size: 15px;">
			<h3>25/12/2026</h3>
			- New look for the whole app, with 8 color themes in Settings<br>
			- The download queue slides out when you add something<br>
			- Settings are grouped, so there is less to scroll<br>
			- Faster playlists, queue and album pages<br>
			- Updates install from this page, and the taskbar pin stays<br>
			- The settings menu, tables and queue no longer jump around as you click<br>
		</ul>

		<h2>{{ $t('about.titles.usefulLinks') }}</h2>
		<ul class="no-dots">
			<li>
				<a href="https://gitlab.com/deeplydrumming/DeemixFix" target="_blank"> 💻 {{ $t('about.officialWebuiRepo') }}
				</a><br>
			</li>
		</ul>

		<h2>{{ $t('about.titles.license') }}</h2>
		<p>
			<a rel="license" href="https://www.gnu.org/licenses/gpl-3.0.en.html" target="_blank">
				<img alt="GNU General Public License" style="border-width: 0"
					src="https://www.gnu.org/graphics/gplv3-127x51.png" />
			</a>
		</p>
		<i18n path="about.lincensedUnder.text" tag="p">
			<template #gpl3>
				<a rel="license" href="https://www.gnu.org/licenses/gpl-3.0.en.html" target="_blank">{{
					$t('about.lincensedUnder.gpl3')
					}}</a>
			</template>
		</i18n>
	</div>
</template>

<script>
import { mapGetters } from 'vuex'

import { useOnline } from '@/use/online'

export default {
	setup() {
		const { isOnline } = useOnline()

		return { isOnline }
	},
	data: () => ({
		// Only the desktop app can update itself, not the page opened in a browser
		canUpdate: !!window.api,
		canInstall: false,
		hasChecked: false,
		isChecking: false,
		isInstalling: false,
		progress: 0,
		updateError: ''
	}),
	computed: {
		...mapGetters(['getAppInfo']),
		current() {
			return this.getAppInfo.currentCommit
		},
		latest() {
			return this.getAppInfo.latestCommit
		},
		updateAvailable() {
			return this.getAppInfo.updateAvailable
		},
		deemixVersion() {
			return this.getAppInfo.deemixVersion
		},
		updateStatus() {
			if (this.updateError) return this.updateError
			if (this.isChecking) return this.$t('toasts.checkingUpdates')
			if (this.isInstalling) {
				return this.progress < 100 ? this.$t('about.updates.downloading', { n: this.progress }) : this.$t('about.updates.installing')
			}
			if (this.updateAvailable) return this.$t('about.updates.updateAvailable', { version: this.latest })
			return this.hasChecked ? this.$t('toasts.noUpdateAvailable') : ''
		}
	},
	mounted() {
		if (!this.canUpdate) return

		window.api.receive('updateProgress', percent => {
			this.progress = percent
		})
		this.checkForUpdates()
	},
	methods: {
		async checkForUpdates() {
			this.isChecking = true
			this.updateError = ''

			const { error, canInstall, ...info } = await window.api.checkForUpdates()

			this.isChecking = false
			this.updateError = error || ''
			if (error) return

			this.hasChecked = true
			this.canInstall = canInstall
			this.$store.dispatch('setUpdateInfo', info)
		},
		async installUpdate() {
			this.progress = 0
			this.updateError = ''
			this.isInstalling = true

			// When all goes well the app closes here, and the installer opens the new one
			const { error } = await window.api.installUpdate()

			this.isInstalling = false
			this.updateError = error || ''
		}
	}
}
</script>

<style scoped>
#about_tab {
	max-width: 860px;
}
h2 {
	margin: 28px 0 10px;
}
h3 {
	margin-bottom: 4px;
}
ul {
	margin-bottom: 14px;
	padding-left: 20px;
}
ul.no-dots {
	padding-left: 0;
	list-style: none;
}
li {
	margin-bottom: 4px;
}
i {
	vertical-align: middle;
}
i::v-deep svg {
	width: 20px;
	fill: currentColor;
}
.update {
	display: flex;
	flex-wrap: wrap;
	align-items: center;
	gap: 8px 14px;
	margin-bottom: 16px;
}
.update__status {
	color: var(--ink-soft);
	font-variant-numeric: tabular-nums;
}
.update__status--error {
	color: var(--red);
}
.app-status {
	display: inline-flex;
	margin-bottom: 16px;
	padding: 3px 12px;
	border: 1px solid var(--green);
	border-radius: 99px;
	color: var(--green);
	font-size: 14px;
}
.app-status.offline {
	border-color: var(--red);
	color: var(--red);
}
</style>
