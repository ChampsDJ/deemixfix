<template>
	<section id="download_tab_container" :class="{ 'tab-hidden': !isExpanded }" aria-label="downloads">
		<!-- Slides the queue in and out -->
		<button
			id="toggle_download_tab"
			:aria-expanded="isExpanded ? 'true' : 'false'"
			aria-controls="download_panel"
			:aria-label="$t('globals.toggle_download_tab_hint')"
			:title="$t('globals.toggle_download_tab_hint')"
			@click.prevent="toggleDownloadTab"
		>
			<i class="material-icons">{{ isExpanded ? 'chevron_right' : 'chevron_left' }}</i>
			<span v-if="activeCount && !isExpanded" class="queue-count">{{ activeCount }}</span>
		</button>

		<div id="download_panel">
			<!-- Drag handler -->
			<div class="queue-resize" @mousedown.prevent="startDrag"></div>

			<header class="queue-header">
				<h2>{{ $t('downloads').capitalize() }}</h2>
				<button v-if="clientMode" class="btn" :title="$t('globals.open_downloads_folder')" @click="openDownloadsFolder">
					<i class="material-icons">folder_open</i>{{ $t('queue.openFolder') }}
				</button>
			</header>
			<div class="queue-actions">
				<button id="clean_queue" class="btn" :disabled="isEmpty" @click="cleanQueue">
					<i class="material-icons">clear_all</i>{{ $t('globals.clean_queue_hint') }}
				</button>
				<button id="cancel_queue" class="btn" :disabled="isEmpty" @click="cancelQueue">
					<i class="material-icons">delete_sweep</i>{{ $t('globals.cancel_queue_hint') }}
				</button>
			</div>

			<div v-if="isEmpty" class="queue-empty">
				<div class="queue-empty__bars" aria-hidden="true"><span v-for="n in 5" :key="n"></span></div>
				<h2>{{ $t('queue.nothingToDo') }}</h2>
				<p>{{ $t('queue.hint') }}</p>
			</div>

			<template v-else>
				<div id="download_list" ref="list" :class="{ slim: isSlim }">
					<QueueItem
						v-for="item in queueList"
						:key="item.uuid"
						:queue-item="item"
						:show-tags="showTags"
						@show-errors="showErrorsTab"
						@remove-item="onRemoveItem"
						@retry-download="onRetryDownload"
					/>
				</div>
				<!-- Under the list, so the list stays put when the last download finishes -->
				<p v-if="!activeCount" class="queue-idle">{{ $t('queue.nothingToDo') }}</p>
			</template>
		</div>
	</section>
</template>

<script>
import { mapActions, mapGetters } from 'vuex'
import QueueItem from '@/components/downloads/QueueItem.vue'

import { socket } from '@/utils/socket'
import { toast } from '@/utils/toasts'
import { fetchData, postToServer } from '@/utils/api'
import EventBus from '@/utils/EventBus'

const tabMinWidth = 300
const tabMaxWidth = 500

export default {
	components: {
		QueueItem
	},
	data() {
		return {
			cachedTabWidth: Math.max(parseInt(localStorage.getItem('downloadTabWidth')) || 360, tabMinWidth),
			queue: [],
			queueList: {},
			queueComplete: [],
			// Always starts closed. It opens when something is added, and stays open until you close it.
			isExpanded: false
		}
	},
	computed: {
		...mapGetters({
			clientMode: 'getClientMode',
			isSlim: 'getSlimDownloads',
			showTags: 'getShowBitrateTags'
		}),
		isEmpty() {
			return Object.keys(this.queueList).length === 0
		},
		activeCount() {
			return Object.values(this.queueList).filter(el => el.status !== 'download finished').length
		},
		finishedWithoutErrors() {
			const isCompletedWithoutErrors = el => (el.status || '') === 'download finished' && el.errors.length === 0

			return Object.values(this.queueList).filter(isCompletedWithoutErrors)
		}
	},
	created() {
		const checkIfToggleBar = keyEvent => {
			if (!(keyEvent.ctrlKey && keyEvent.key === 'b')) return

			this.toggleDownloadTab()
		}

		document.addEventListener('keyup', checkIfToggleBar)
		EventBus.$on('downloads:open', this.openDownloadTab)

		this.$on('hook:destroyed', () => {
			document.removeEventListener('keyup', checkIfToggleBar)
			EventBus.$off('downloads:open', this.openDownloadTab)
		})
	},
	watch: {
		isExpanded(isExpanded) {
			// The page makes room for it (App.vue)
			document.documentElement.classList.toggle('queue-open', isExpanded)
		}
	},
	mounted() {
		socket.on('startDownload', this.startDownload)
		socket.on('startConversion', this.startConversion)
		socket.on('finishConversion', this.finishConversion)
		// socket.on('init_downloadQueue', this.initQueue)
		socket.on('addedToQueue', this.addToQueue)
		socket.on('updateQueue', this.updateQueue)
		socket.on('removedFromQueue', this.removeFromQueue)
		socket.on('finishDownload', this.finishDownload)
		socket.on('removedAllDownloads', this.removeAllDownloads)
		socket.on('removedFinishedDownloads', this.removedFinishedDownloads)

		fetchData('getQueue')
			.then(res => {
				this.initQueue(res)
			})
			.catch(console.error)

		this.setTabWidth(this.cachedTabWidth)

		document.addEventListener('mouseup', () => {
			document.removeEventListener('mousemove', this.handleDrag)
		})

		window.addEventListener('beforeunload', () => {
			localStorage.setItem('downloadTabWidth', this.cachedTabWidth)
		})
	},
	methods: {
		...mapActions(['setErrors']),
		onRemoveItem(uuid) {
			socket.emit('removeFromQueue', uuid)
		},
		onRetryDownload(uuid) {
			console.log("Retry", uuid)
			postToServer('retryDownload', {uuid})
		},
		setTabWidth(newWidth) {
			document.documentElement.style.setProperty('--queue-width', newWidth + 'px')
		},
		initQueue(data) {
			const {
				queueOrder: initQueue,
				//		queueComplete: initQueueComplete,
				current: currentItem,
				queue: initQueueList,
				restored
			} = data

			const initQueueComplete = Object.values(initQueueList)
				.filter(el => ['completed', 'withErrors', 'failed'].includes(el.status))
				.map(el => el.uuid)

			if (initQueueComplete && initQueueComplete.length) {
				initQueueComplete.forEach(item => {
					initQueueList[item].silent = true
					this.addToQueue(initQueueList[item])
				})
			}

			if (currentItem) {
				currentItem.silent = true
				this.addToQueue(currentItem, true)
			}

			initQueue.forEach(item => {
				if (!initQueueList[item]) return
				initQueueList[item].silent = true
				this.addToQueue(initQueueList[item])
			})

			if (restored) {
				toast(this.$t('toasts.queueRestored'), 'done', true, 'restoring_queue')
				socket.emit('queueRestored')
			}
		},
		addToQueue(queueItem, current = false) {
			if (Array.isArray(queueItem)) {
				if (queueItem.length > 1) {
					queueItem.forEach(item => {
						item.silent = true
						this.addToQueue(item)
					})
					toast(this.$t('toasts.addedMoreToQueue', { n: queueItem.length }), 'playlist_add_check')
					return
				} else {
					queueItem = queueItem[0]
				}
			}

			// Add implicit values back
			queueItem.downloaded = queueItem.downloaded || 0
			queueItem.failed = queueItem.failed || 0
			queueItem.progress = queueItem.progress || 0
			queueItem.conversion = queueItem.conversion || 0
			queueItem.errors = queueItem.errors || []

			// * Here we have only queueItem objects
			this.$set(queueItem, 'current', current)
			this.$set(this.queueList, queueItem.uuid, queueItem)

			// * Used when opening the app in another tab
			const itemIsAlreadyDownloaded = queueItem.downloaded + queueItem.failed == queueItem.size

			if (itemIsAlreadyDownloaded) {
				const itemIsNotInCompletedQueue = !this.queueComplete.includes(queueItem.uuid)

				this.$set(this.queueList[queueItem.uuid], 'status', 'download finished')

				if (itemIsNotInCompletedQueue) {
					// * Add it
					this.queueComplete.push(queueItem.uuid)
				}
			} else {
				const itemIsNotInQueue = !this.queue.includes(queueItem.uuid)

				if (itemIsNotInQueue) {
					this.queue.push(queueItem.uuid)
				}
			}

			const needToStartDownload = !itemIsAlreadyDownloaded && ((queueItem.progress > 0 && queueItem.progress < 100) || current)

			if (needToStartDownload) {
				this.startDownload(queueItem.uuid)
			}

			if (!queueItem.silent) {
				toast(this.$t('toasts.addedToQueue', { item: queueItem.title }), 'playlist_add_check')
			}
		},
		updateQueue(update) {
			// downloaded and failed default to false?
			const { uuid, downloaded, failed, progress, conversion, error, data, errid, stack, postFailed } = update

			if (uuid && this.queue.includes(uuid)) {
				if (downloaded) {
					this.queueList[uuid].downloaded++
				}

				if (failed) {
					this.queueList[uuid].failed++
					this.queueList[uuid].errors.push({ message: error, data, errid, stack })
				}

				if (progress) {
					this.queueList[uuid].progress = progress
				}

				if (conversion) {
					this.queueList[uuid].conversion = conversion
				}

				if (postFailed) {
					this.queueList[uuid].errors.push({ message: error, data, stack })
				}
			}
		},
		removeFromQueue(uuid) {
			const index = this.queue.indexOf(uuid)

			if (index > -1) {
				this.$delete(this.queue, index)
				this.$delete(this.queueList, uuid)
			}
		},
		removeAllDownloads(currentItem) {
			this.queueComplete = []

			if (!currentItem) {
				this.queue = []
				this.queueList = {}
			} else {
				this.queue = [currentItem]

				const tempQueueItem = this.queueList[currentItem]

				this.queueList = {}
				this.queueList[currentItem] = tempQueueItem
			}
		},
		removedFinishedDownloads() {
			// TODO: Make this a computed property
			this.queueComplete = this.finishedWithoutErrors.map(el => el.uuid)

			this.queueComplete.forEach(uuid => {
				this.$delete(this.queueList, uuid)
			})

			this.queueComplete = []
		},
		toggleDownloadTab() {
			this.isExpanded = !this.isExpanded
		},
		openDownloadTab() {
			this.isExpanded = true
		},
		cleanQueue() {
			socket.emit('removeFinishedDownloads')
		},
		cancelQueue() {
			socket.emit('cancelAllDownloads')
		},
		openDownloadsFolder() {
			// if (this.clientMode) {
			window.api.send('openDownloadsFolder')
			// }
		},
		handleDrag(event) {
			let newWidth = window.innerWidth - event.pageX + 2

			if (newWidth < tabMinWidth) {
				newWidth = tabMinWidth
			} else if (newWidth > tabMaxWidth) {
				newWidth = tabMaxWidth
			}

			this.cachedTabWidth = newWidth
			this.setTabWidth(newWidth)
		},
		startDrag() {
			document.addEventListener('mousemove', this.handleDrag)
		},
		startDownload(uuid) {
			this.$set(this.queueList[uuid], 'status', 'downloading')
		},
		finishDownload(uuid) {
			const isInQueue = this.queue.includes(uuid) || this.queueComplete.includes(uuid)

			if (!isInQueue) return

			this.$set(this.queueList[uuid], 'status', 'download finished')
			toast(this.$t('toasts.finishDownload', { item: this.queueList[uuid].title }), 'done')

			const index = this.queue.indexOf(uuid)

			if (index > -1) {
				this.queue.splice(index, 1)
				this.queueComplete.push(uuid)
			}

			if (this.queue.length <= 0) {
				toast(this.$t('toasts.allDownloaded'), 'done_all')
			}
		},
		startConversion(uuid) {
			this.$set(this.queueList[uuid], 'status', 'converting')
			this.$set(this.queueList[uuid], 'conversion', 0)
		},
		finishConversion(downloadObject) {
			this.$set(this.queueList[downloadObject.uuid], 'size', downloadObject.size)
		},
		async showErrorsTab(item) {
			await this.setErrors(item)

			this.$router.push({ name: 'Errors' })
		}
	}
}
</script>

<style scoped>
#download_tab_container {
	position: fixed;
	z-index: 20;
	top: 0;
	right: 0;
	bottom: 0;
	width: var(--queue-width);
	max-width: calc(100vw - 100px);
	transition: transform 180ms ease-out;
}
#download_tab_container.tab-hidden {
	transform: translateX(100%);
}

#download_panel {
	display: flex;
	flex-direction: column;
	gap: 12px;
	height: 100%;
	padding: 20px 18px;
	border-left: 1px solid var(--line);
	background: var(--panel);
	box-shadow: -14px 0 34px rgba(0, 0, 0, 0.25);
}
/* Closed, it's out of reach for the keyboard too */
.tab-hidden #download_panel {
	box-shadow: none;
	transition: visibility 0s 180ms;
	visibility: hidden;
}

#toggle_download_tab {
	position: absolute;
	top: calc(50% - 52px);
	right: 100%;
	display: flex;
	flex-direction: column;
	align-items: center;
	justify-content: center;
	gap: 8px;
	width: 34px;
	height: 104px;
	border: 1px solid var(--line);
	border-right: 0;
	border-radius: 14px 0 0 14px;
	background: var(--panel-2);
	color: var(--ink);
	cursor: pointer;
}
#toggle_download_tab:hover {
	background: var(--panel-3);
}
.queue-count {
	min-width: 22px;
	padding: 1px 5px;
	border-radius: 99px;
	background: var(--accent);
	color: var(--on-accent);
	font: 700 12px/1.5 var(--font-body);
}

.queue-resize {
	position: absolute;
	top: 0;
	bottom: 0;
	left: 0;
	width: 6px;
	cursor: ew-resize;
}
.queue-resize:hover {
	background: var(--line);
}

.queue-header {
	display: flex;
	align-items: center;
	justify-content: space-between;
	gap: 12px;
	min-height: 38px;
}
.queue-idle {
	color: var(--ink-soft);
}

.queue-empty {
	display: grid;
	gap: 8px;
	margin: auto;
	padding-bottom: 60px;
	color: var(--ink-soft);
	text-align: center;
	justify-items: center;
}
.queue-empty h2 {
	color: var(--ink);
	font-size: 24px;
}
.queue-empty__bars {
	display: flex;
	align-items: flex-end;
	gap: 6px;
	height: 66px;
	margin-bottom: 10px;
}
.queue-empty__bars span {
	width: 12px;
	border-radius: 4px;
}
.queue-empty__bars span:nth-child(1) {
	height: 26px;
	background: #e0588f;
}
.queue-empty__bars span:nth-child(2) {
	height: 44px;
	background: #e38a5b;
}
.queue-empty__bars span:nth-child(3) {
	height: 62px;
	background: #e0b94f;
}
.queue-empty__bars span:nth-child(4) {
	height: 38px;
	background: #63bf8f;
}
.queue-empty__bars span:nth-child(5) {
	height: 20px;
	background: #5aaed0;
}

#download_list {
	display: flex;
	flex: 1;
	flex-direction: column;
	gap: 10px;
	min-height: 0;
	margin-right: -10px;
	overflow-y: auto;
	scrollbar-gutter: stable;
}

.queue-actions {
	display: flex;
	flex-wrap: wrap;
	gap: 10px;
}
.queue-actions .btn {
	flex: 1 1 auto;
	padding: 0 10px;
}
</style>
