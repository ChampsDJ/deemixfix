<template>
	<div class="settings">
		<header class="settings-header">
			<h1>{{ $t('settings.title') }}</h1>
			<button class="btn" @click="resetToDefault">{{ $t('settings.reset') }}</button>
			<button class="btn btn-primary" @click="saveSettings">{{ $t('settings.save') }}</button>
		</header>

		<div class="settings-body">
			<nav ref="nav" class="settings-nav" :aria-label="$t('settings.title')">
				<button
					v-for="{ id, label } in sections"
					:key="id"
					:aria-current="section === id ? 'true' : null"
					@click="openSection(id)"
				>
					{{ $t(label) }}
				</button>
			</nav>

			<div class="settings-sections">
				<section v-show="section === 'login'" :data-section="'login'">
					<div class="panel">
						<h2>{{ $t('settings.login.title') }}</h2>
						<div v-if="isLoggedIn" id="logged_in_info" ref="loggedInInfo">
							<img id="settings_picture" ref="userpicture" :src="pictureHref" alt="Profile Picture" />
							<div class="user_info">
								<i18n path="settings.login.loggedIn" tag="p">
									<template #username>
										<strong id="settings_username" ref="username">{{ user.name || 'not logged' }}</strong>
									</template>
								</i18n>
								<p class="secondary-text">{{ userLicense }} | {{ user.country }}</p>
							</div>
							<button class="btn" @click="logout">{{ $t('settings.login.logout') }}</button>
							<select v-if="accounts.length > 1" id="family_account" v-model="accountNum" @change="changeAccount">
								<option v-for="(account, i) in accounts" :key="account.id || i" :value="i.toString()">
									{{ account.name }}
								</option>
							</select>
						</div>

						<div v-else>
							<p class="input-group-text">{{ $t('settings.login.arl.title') }}</p>
							<div class="input-with-button">
								<input id="login_input_arl" ref="loginInput" :value="arl" autocomplete="off" placeholder="ARL" type="password" />
								<button class="btn btn-only-icon" aria-label="copy" @click="copyARLtoClipboard">
									<i class="material-icons">assignment</i>
								</button>
								<button id="login_button" class="btn btn-primary" @click="loginButton">{{ $t('settings.login.arl.update') }}</button>
							</div>
							<p class="settings-note">
								<router-link :to="{ name: 'ARL' }">{{ $t('settings.login.arl.question') }}</router-link>
							</p>
						</div>
					</div>
				</section>
				<section v-show="section === 'appearance'" :data-section="'appearance'">
					<div class="panel">
						<h2>{{ $t('settings.appearance.colors') }}</h2>
						<p class="settings-note">{{ $t('settings.appearance.colorsHint') }}</p>
						<div class="theme-picker" role="radiogroup" :aria-label="$t('settings.appearance.colors')">
							<button
								v-for="theme in THEMES"
								:key="theme.id"
								role="radio"
								:aria-checked="currentTheme === theme.id ? 'true' : 'false'"
								:data-pick="theme.id"
								@click="currentTheme = theme.id"
							>
								<span class="theme-picker__tile" :data-theme="theme.id"><span><i></i><i></i><i></i></span></span>
								{{ theme.name }}
							</button>
						</div>
					</div>
					<div class="panel">
						<h2>{{ $t('settings.appearance.layout') }}</h2>
						<div class="settings-grid">
							<label class="with-checkbox">
								<input v-model="modelSlimDownloads" type="checkbox" />
								<span class="checkbox-text">{{ $t('settings.appearance.slimDownloadTab') }}</span>
							</label>
							<label class="with-checkbox">
								<input v-model="modelShowBitrateTags" type="checkbox" />
								<span class="checkbox-text">{{ $t('settings.appearance.bitrateTags') }}</span>
							</label>
							<label class="with-checkbox">
								<input v-model="modelSlimSidebar" type="checkbox" />
								<span class="checkbox-text">{{ $t('settings.appearance.slimSidebar') }}</span>
							</label>
							<label class="with-checkbox">
								<input v-model="modelShowSearchButton" type="checkbox" />
								<span class="checkbox-text">{{ $t('settings.appearance.searchButton') }}</span>
							</label>
						</div>
					</div>
					<div class="panel">
						<h2>{{ $t('settings.language') }}</h2>
						<select id="language" :value="currentLocale" @change="changeLocale($event.target.value)">
							<option v-for="locale in locales" :key="locale" :value="locale">
								{{ `${flags[locale].eng} (${flags[locale].name})` }}
							</option>
						</select>
					</div>
				</section>
				<section v-show="section === 'downloads'" :data-section="'downloads'">
					<div class="panel">
						<h2>{{ $t('settings.downloads.title') }}</h2>
						<div class="settings-grid">
							<div class="input-group">
								<p class="input-group-text">{{ $t('settings.downloads.maxBitrate.title') }}</p>
								<select v-model="settings.maxBitrate">
								<option value="9" :disabled="!canDownload(9)">{{ $t('settings.downloads.maxBitrate.9') }}</option>
								<option value="3" :disabled="!canDownload(3)">{{ $t('settings.downloads.maxBitrate.3') }}</option>
								<option value="1" :disabled="!canDownload(1)">{{ $t('settings.downloads.maxBitrate.1') }}</option>
								</select>
							</div>
							<div class="input-group">
								<p class="input-group-text">{{ $t('settings.downloads.overwriteFile.title') }}</p>
								<select v-model="settings.overwriteFile">
								<option value="y">{{ $t('settings.downloads.overwriteFile.y') }}</option>
								<option value="n">{{ $t('settings.downloads.overwriteFile.n') }}</option>
								<option value="e">{{ $t('settings.downloads.overwriteFile.e') }}</option>
								<option value="b">{{ $t('settings.downloads.overwriteFile.b') }}</option>
								<option value="t">{{ $t('settings.downloads.overwriteFile.t') }}</option>
								<option value="l">{{ $t('settings.downloads.overwriteFile.l') }}</option>
								</select>
							</div>
							<div class="input-group">
								<p class="input-group-text">{{ $t('settings.downloads.queueConcurrency') }}</p>
								<input v-model.number="settings.queueConcurrency" min="1" type="number" />
							</div>
							<div class="input-group">
								<p class="input-group-text">{{ $t('settings.other.executeCommand.title') }}</p>
								<p class="secondary-text">{{ $t('settings.other.executeCommand.description') }}</p>
								<p>{{ settings.executeCommand || $t('globals.empty').capitalize() }}</p>
							</div>
						</div>
						<div class="settings-grid">
							<label class="with-checkbox">
								<input v-model="settings.fallbackBitrate" type="checkbox" />
								<span class="checkbox-text">{{ $t('settings.downloads.fallbackBitrate') }}</span>
							</label>
							<label class="with-checkbox">
								<input v-model="settings.fallbackSearch" type="checkbox" />
								<span class="checkbox-text">{{ $t('settings.downloads.fallbackSearch') }}</span>
							</label>
							<label class="with-checkbox">
								<input v-model="settings.fallbackISRC" type="checkbox" />
								<span class="checkbox-text">{{ $t('settings.downloads.fallbackISRC') }}</span>
							</label>
							<label class="with-checkbox">
								<input v-model="settings.logErrors" type="checkbox" />
								<span class="checkbox-text">{{ $t('settings.downloads.logErrors') }}</span>
							</label>
							<label class="with-checkbox">
								<input v-model="settings.logSearched" type="checkbox" />
								<span class="checkbox-text">{{ $t('settings.downloads.logSearched') }}</span>
							</label>
							<label class="with-checkbox">
								<input v-model="settings.feelingLucky" type="checkbox" />
								<span class="checkbox-text">{{ $t('settings.downloads.feelingLucky') }}</span>
							</label>
							<label class="with-checkbox">
								<input v-model="settings.syncedLyrics" type="checkbox" />
								<span class="checkbox-text">{{ $t('settings.downloads.syncedLyrics') }}</span>
							</label>
							<label class="with-checkbox">
								<input v-model="settings.createM3U8File" type="checkbox" />
								<span class="checkbox-text">{{ $t('settings.downloads.createM3U8File') }}</span>
							</label>
							<label v-if="clientMode" class="with-checkbox">
								<input v-model="settings.clearQueueOnExit" type="checkbox" />
								<span class="checkbox-text">{{ $t('settings.downloads.clearQueueOnExit') }}</span>
							</label>
						</div>
						<div class="input-group" v-if="settings.createM3U8File">
							<p class="input-group-text">{{ $t('settings.downloads.playlistFilenameTemplate') }}</p>
							<input v-model="settings.playlistFilenameTemplate" type="text" />
						</div>
					</div>
				</section>
				<section v-show="section === 'folders'" :data-section="'folders'">
					<div class="panel">
						<h2>{{ $t('settings.downloadPath.title') }}</h2>
						<div class="input-with-button">
							<input v-model="settings.downloadLocation" autocomplete="off" type="text" />
							<button v-if="clientMode" class="btn btn-only-icon" aria-label="folder" @click="selectDownloadFolder">
								<i class="material-icons">folder_open</i>
							</button>
						</div>
					</div>
					<div class="panel">
						<h2>{{ $t('settings.folders.title') }}</h2>
						<div class="settings-grid">
							<div>
								<label class="with-checkbox">
									<input v-model="settings.createPlaylistFolder" type="checkbox" />
									<span class="checkbox-text">{{ $t('settings.folders.createPlaylistFolder') }}</span>
								</label>
								<div class="input-group" v-if="settings.createPlaylistFolder">
									<p class="input-group-text">{{ $t('settings.folders.playlistNameTemplate') }}</p>
									<input v-model="settings.playlistNameTemplate" type="text" />
								</div>
							</div>
							<div>
								<label class="with-checkbox">
									<input v-model="settings.createArtistFolder" type="checkbox" />
									<span class="checkbox-text">{{ $t('settings.folders.createArtistFolder') }}</span>
								</label>
								<div class="input-group" v-if="settings.createArtistFolder">
									<p class="input-group-text">{{ $t('settings.folders.artistNameTemplate') }}</p>
									<input v-model="settings.artistNameTemplate" type="text" />
								</div>
							</div>
							<div>
								<label class="with-checkbox">
									<input v-model="settings.createAlbumFolder" type="checkbox" />
									<span class="checkbox-text">{{ $t('settings.folders.createAlbumFolder') }}</span>
								</label>
								<div class="input-group" v-if="settings.createAlbumFolder">
									<p class="input-group-text">{{ $t('settings.folders.albumNameTemplate') }}</p>
									<input v-model="settings.albumNameTemplate" type="text" />
								</div>
							</div>
						</div>
						<div class="settings-grid">
							<label class="with-checkbox">
								<input v-model="settings.createCDFolder" type="checkbox" />
								<span class="checkbox-text">{{ $t('settings.folders.createCDFolder') }}</span>
							</label>
							<label class="with-checkbox">
								<input v-model="settings.createStructurePlaylist" type="checkbox" />
								<span class="checkbox-text">{{ $t('settings.folders.createStructurePlaylist') }}</span>
							</label>
							<label class="with-checkbox">
								<input v-model="settings.createSingleFolder" type="checkbox" />
								<span class="checkbox-text">{{ $t('settings.folders.createSingleFolder') }}</span>
							</label>
						</div>
					</div>
				</section>
				<section v-show="section === 'templates'" :data-section="'templates'">
					<div class="panel">
						<h2>{{ $t('settings.templates.title') }}</h2>
						<div class="input-group">
							<p class="input-group-text">{{ $t('settings.templates.tracknameTemplate') }}</p>
							<input v-model="settings.tracknameTemplate" type="text" />
							<TemplateVariablesList :template-variables="trackTemplateVariables" @variable-click="onTemplateVariableClick">
								<template #title>{{ $t('settings.templates.tracknameAvailableVariables') }}</template>
							</TemplateVariablesList>
						</div>
						<div class="input-group">
							<p class="input-group-text">{{ $t('settings.templates.albumTracknameTemplate') }}</p>
							<input v-model="settings.albumTracknameTemplate" type="text" />
							<TemplateVariablesList :template-variables="trackTemplateVariables" @variable-click="onTemplateVariableClick">
								<template #title>{{ $t('settings.templates.albumTracknameAvailableVariables') }}</template>
							</TemplateVariablesList>
						</div>
						<div class="input-group">
							<p class="input-group-text">{{ $t('settings.templates.playlistTracknameTemplate') }}</p>
							<input v-model="settings.playlistTracknameTemplate" type="text" />
							<TemplateVariablesList :template-variables="trackTemplateVariables" @variable-click="onTemplateVariableClick">
								<template #title>{{ $t('settings.templates.playlistTracknameAvailableVariables') }}</template>
							</TemplateVariablesList>
						</div>
					</div>
					<div class="panel">
						<h2>{{ $t('settings.trackTitles.title') }}</h2>
						<div class="settings-grid">
							<div class="input-group">
								<p class="input-group-text">{{ $t('settings.trackTitles.paddingSize') }}</p>
								<input v-model="settings.paddingSize" max="10" type="number" />
							</div>
							<div class="input-group">
								<p class="input-group-text">{{ $t('settings.trackTitles.illegalCharacterReplacer') }}</p>
								<input v-model="settings.illegalCharacterReplacer" type="text" />
							</div>
							<div class="input-group">
								<p class="input-group-text">{{ $t('settings.other.titleCasing') }}</p>
								<select v-model="settings.titleCasing">
								<option value="nothing">{{ $t('settings.other.casing.nothing') }}</option>
								<option value="lower">{{ $t('settings.other.casing.lower') }}</option>
								<option value="upper">{{ $t('settings.other.casing.upper') }}</option>
								<option value="start">{{ $t('settings.other.casing.start') }}</option>
								<option value="sentence">{{ $t('settings.other.casing.sentence') }}</option>
								</select>
							</div>
							<div class="input-group">
								<p class="input-group-text">{{ $t('settings.other.artistCasing') }}</p>
								<select v-model="settings.artistCasing">
								<option value="nothing">{{ $t('settings.other.casing.nothing') }}</option>
								<option value="lower">{{ $t('settings.other.casing.lower') }}</option>
								<option value="upper">{{ $t('settings.other.casing.upper') }}</option>
								<option value="start">{{ $t('settings.other.casing.start') }}</option>
								<option value="sentence">{{ $t('settings.other.casing.sentence') }}</option>
								</select>
							</div>
							<div class="input-group">
								<p class="input-group-text">{{ $t('settings.other.featuredToTitle.title') }}</p>
								<select v-model="settings.featuredToTitle">
								<option value="0">{{ $t('settings.other.featuredToTitle.0') }}</option>
								<option value="1">{{ $t('settings.other.featuredToTitle.1') }}</option>
								<option value="3">{{ $t('settings.other.featuredToTitle.3') }}</option>
								<option value="2">{{ $t('settings.other.featuredToTitle.2') }}</option>
								</select>
							</div>
						</div>
						<div class="settings-grid">
							<label class="with-checkbox">
								<input v-model="settings.padTracks" type="checkbox" />
								<span class="checkbox-text">{{ $t('settings.trackTitles.padTracks') }}</span>
							</label>
							<label class="with-checkbox">
								<input v-model="settings.removeAlbumVersion" type="checkbox" />
								<span class="checkbox-text">{{ $t('settings.other.removeAlbumVersion') }}</span>
							</label>
						</div>
					</div>
				</section>
				<section v-show="section === 'covers'" :data-section="'covers'">
					<div class="panel">
						<h2>{{ $t('settings.covers.title') }}</h2>
						<div class="settings-grid">
							<div>
								<label class="with-checkbox">
									<input v-model="settings.saveArtwork" type="checkbox" />
									<span class="checkbox-text">{{ $t('settings.covers.saveArtwork') }}</span>
								</label>
								<div class="input-group" v-if="settings.saveArtwork">
									<p class="input-group-text">{{ $t('settings.covers.coverImageTemplate') }}</p>
									<input v-model="settings.coverImageTemplate" type="text" />
								</div>
							</div>
							<div>
								<label class="with-checkbox">
									<input v-model="settings.saveArtworkArtist" type="checkbox" />
									<span class="checkbox-text">{{ $t('settings.covers.saveArtworkArtist') }}</span>
								</label>
								<div class="input-group" v-if="settings.saveArtworkArtist">
									<p class="input-group-text">{{ $t('settings.covers.artistImageTemplate') }}</p>
									<input v-model="settings.artistImageTemplate" type="text" />
								</div>
							</div>
							<div class="input-group">
								<p class="input-group-text">{{ $t('settings.covers.localArtworkSize') }}</p>
								<input v-model.number="settings.localArtworkSize" max="10000" min="100" step="100" type="number" />
								<p v-if="settings.localArtworkSize > 1200" class="settings-warning">⚠️ {{ $t('settings.covers.imageSizeWarning') }}</p>
							</div>
							<div class="input-group">
								<p class="input-group-text">{{ $t('settings.covers.embeddedArtworkSize') }}</p>
								<input v-model.number="settings.embeddedArtworkSize" max="10000" min="100" step="100" type="number" />
								<p v-if="settings.embeddedArtworkSize > 1200" class="settings-warning">⚠️ {{ $t('settings.covers.imageSizeWarning') }}</p>
							</div>
							<div class="input-group">
								<p class="input-group-text">{{ $t('settings.covers.localArtworkFormat.title') }}</p>
								<select v-model="settings.localArtworkFormat">
									<option value="jpg">{{ $t('settings.covers.localArtworkFormat.jpg') }}</option>
									<option value="png">{{ $t('settings.covers.localArtworkFormat.png') }}</option>
									<option value="jpg,png">{{ $t('settings.covers.localArtworkFormat.both') }}</option>
								</select>
							</div>
							<div class="input-group">
								<p class="input-group-text">{{ $t('settings.covers.jpegImageQuality') }}</p>
								<input v-model.number="settings.jpegImageQuality" max="100" min="1" type="number" />
							</div>
						</div>
						<div class="settings-grid">
							<div>
								<label class="with-checkbox">
									<input v-model="settings.embeddedArtworkPNG" type="checkbox" />
									<span class="checkbox-text">{{ $t('settings.covers.embeddedArtworkPNG') }}</span>
								</label>
								<p v-if="settings.embeddedArtworkPNG" class="settings-warning">⚠️ {{ $t('settings.covers.embeddedPNGWarning') }}</p>
							</div>
							<label class="with-checkbox">
								<input v-model="settings.tags.coverDescriptionUTF8" type="checkbox" />
								<span class="checkbox-text">{{ $t('settings.covers.coverDescriptionUTF8') }}</span>
							</label>
						</div>
					</div>
				</section>
				<section v-show="section === 'tags'" :data-section="'tags'">
					<div class="panel">
						<h2>{{ $t('settings.tags.head') }}</h2>
						<div class="settings-grid settings-grid--small">
							<label class="with-checkbox">
								<input v-model="settings.tags.title" type="checkbox" />
								<span class="checkbox-text">{{ $t('settings.tags.title') }}</span>
							</label>
							<label class="with-checkbox">
								<input v-model="settings.tags.artist" type="checkbox" />
								<span class="checkbox-text">{{ $t('settings.tags.artist') }}</span>
							</label>
							<label v-if="settings.tags.multiArtistSeparator != 'default'" class="with-checkbox">
								<input v-model="settings.tags.artists" type="checkbox" />
								<span class="checkbox-text">{{ $t('settings.tags.artists') }}</span>
							</label>
							<label class="with-checkbox">
								<input v-model="settings.tags.album" type="checkbox" />
								<span class="checkbox-text">{{ $t('settings.tags.album') }}</span>
							</label>
							<label class="with-checkbox">
								<input v-model="settings.tags.cover" type="checkbox" />
								<span class="checkbox-text">{{ $t('settings.tags.cover') }}</span>
							</label>
							<label class="with-checkbox">
								<input v-model="settings.tags.trackNumber" type="checkbox" />
								<span class="checkbox-text">{{ $t('settings.tags.trackNumber') }}</span>
							</label>
							<label class="with-checkbox">
								<input v-model="settings.tags.trackTotal" type="checkbox" />
								<span class="checkbox-text">{{ $t('settings.tags.trackTotal') }}</span>
							</label>
							<label class="with-checkbox">
								<input v-model="settings.tags.discNumber" type="checkbox" />
								<span class="checkbox-text">{{ $t('settings.tags.discNumber') }}</span>
							</label>
							<label class="with-checkbox">
								<input v-model="settings.tags.discTotal" type="checkbox" />
								<span class="checkbox-text">{{ $t('settings.tags.discTotal') }}</span>
							</label>
							<label class="with-checkbox">
								<input v-model="settings.tags.albumArtist" type="checkbox" />
								<span class="checkbox-text">{{ $t('settings.tags.albumArtist') }}</span>
							</label>
							<label class="with-checkbox">
								<input v-model="settings.tags.genre" type="checkbox" />
								<span class="checkbox-text">{{ $t('settings.tags.genre') }}</span>
							</label>
							<label class="with-checkbox">
								<input v-model="settings.tags.year" type="checkbox" />
								<span class="checkbox-text">{{ $t('settings.tags.year') }}</span>
							</label>
							<label class="with-checkbox">
								<input v-model="settings.tags.date" type="checkbox" />
								<span class="checkbox-text">{{ $t('settings.tags.date') }}</span>
							</label>
							<label class="with-checkbox">
								<input v-model="settings.tags.explicit" type="checkbox" />
								<span class="checkbox-text">{{ $t('settings.tags.explicit') }}</span>
							</label>
							<label class="with-checkbox">
								<input v-model="settings.tags.isrc" type="checkbox" />
								<span class="checkbox-text">{{ $t('settings.tags.isrc') }}</span>
							</label>
							<label class="with-checkbox">
								<input v-model="settings.tags.length" type="checkbox" />
								<span class="checkbox-text">{{ $t('settings.tags.length') }}</span>
							</label>
							<label class="with-checkbox">
								<input v-model="settings.tags.barcode" type="checkbox" />
								<span class="checkbox-text">{{ $t('settings.tags.barcode') }}</span>
							</label>
							<label class="with-checkbox">
								<input v-model="settings.tags.bpm" type="checkbox" />
								<span class="checkbox-text">{{ $t('settings.tags.bpm') }}</span>
							</label>
							<label class="with-checkbox">
								<input v-model="settings.tags.replayGain" type="checkbox" />
								<span class="checkbox-text">{{ $t('settings.tags.replayGain') }}</span>
							</label>
							<label class="with-checkbox">
								<input v-model="settings.tags.label" type="checkbox" />
								<span class="checkbox-text">{{ $t('settings.tags.label') }}</span>
							</label>
							<label class="with-checkbox">
								<input v-model="settings.tags.lyrics" type="checkbox" />
								<span class="checkbox-text">{{ $t('settings.tags.lyrics') }}</span>
							</label>
							<label class="with-checkbox">
								<input v-model="settings.tags.syncedLyrics" type="checkbox" />
								<span class="checkbox-text">{{ $t('settings.tags.syncedLyrics') }}</span>
							</label>
							<label class="with-checkbox">
								<input v-model="settings.tags.copyright" type="checkbox" />
								<span class="checkbox-text">{{ $t('settings.tags.copyright') }}</span>
							</label>
							<label class="with-checkbox">
								<input v-model="settings.tags.composer" type="checkbox" />
								<span class="checkbox-text">{{ $t('settings.tags.composer') }}</span>
							</label>
							<label class="with-checkbox">
								<input v-model="settings.tags.involvedPeople" type="checkbox" />
								<span class="checkbox-text">{{ $t('settings.tags.involvedPeople') }}</span>
							</label>
							<label class="with-checkbox">
								<input v-model="settings.tags.source" type="checkbox" />
								<span class="checkbox-text">{{ $t('settings.tags.source') }}</span>
							</label>
						</div>
						<p v-if="settings.tags.multiArtistSeparator != 'default' && !settings.tags.artists" class="settings-warning">⚠️ {{ $t('settings.tags.artistsWarning') }}</p>
					</div>
					<div class="panel">
						<h2>{{ $t('settings.tags.artistsAndDates') }}</h2>
						<div class="settings-grid">
							<div class="input-group">
								<p class="input-group-text">{{ $t('settings.other.multiArtistSeparator.title') }}</p>
								<select v-model="settings.tags.multiArtistSeparator">
								<option value="nothing">{{ $t('settings.other.multiArtistSeparator.nothing') }}</option>
								<option value="default">{{ $t('settings.other.multiArtistSeparator.default') }}</option>
								<option value="andFeat">{{ $t('settings.other.multiArtistSeparator.andFeat') }}</option>
								<option value=" & ">{{ $t('settings.other.multiArtistSeparator.using', { separator: ' & ' }) }}</option>
								<option value=",">{{ $t('settings.other.multiArtistSeparator.using', { separator: ',' }) }}</option>
								<option value=", ">{{ $t('settings.other.multiArtistSeparator.using', { separator: ', ' }) }}</option>
								<option value="/">{{ $t('settings.other.multiArtistSeparator.using', { separator: '/' }) }}</option>
								<option value=" / ">{{ $t('settings.other.multiArtistSeparator.using', { separator: ' / ' }) }}</option>
								<option value=";">{{ $t('settings.other.multiArtistSeparator.using', { separator: ';' }) }}</option>
								<option value="; ">{{ $t('settings.other.multiArtistSeparator.using', { separator: '; ' }) }}</option>
								</select>
								<p v-if="settings.tags.multiArtistSeparator != 'default'" class="settings-warning">⚠️ {{ $t('settings.other.multiArtistSeparator.warning') }}</p>
							</div>
							<div class="input-group">
								<p class="input-group-text">{{ $t('settings.other.dateFormat.title') }}</p>
								<select v-model="settings.dateFormat">
								<option value="Y-M-D">
									{{
									`${$t('settings.other.dateFormat.year')}-${$t('settings.other.dateFormat.month')}-${$t(
									'settings.other.dateFormat.day'
									)}`
									}}
								</option>
								<option value="Y-D-M">
									{{
									`${$t('settings.other.dateFormat.year')}-${$t('settings.other.dateFormat.day')}-${$t(
									'settings.other.dateFormat.month'
									)}`
									}}
								</option>
								<option value="D-M-Y">
									{{
									`${$t('settings.other.dateFormat.day')}-${$t('settings.other.dateFormat.month')}-${$t(
									'settings.other.dateFormat.year'
									)}`
									}}
								</option>
								<option value="M-D-Y">
									{{
									`${$t('settings.other.dateFormat.month')}-${$t('settings.other.dateFormat.day')}-${$t(
									'settings.other.dateFormat.year'
									)}`
									}}
								</option>
								<option value="Y">{{ $t('settings.other.dateFormat.year') }}</option>
								</select>
							</div>
						</div>
						<div class="settings-grid">
							<label class="with-checkbox">
								<input v-model="settings.tags.singleAlbumArtist" type="checkbox" />
								<span class="checkbox-text">{{ $t('settings.other.singleAlbumArtist') }}</span>
							</label>
							<label class="with-checkbox">
								<input v-model="settings.albumVariousArtists" type="checkbox" />
								<span class="checkbox-text">{{ $t('settings.other.albumVariousArtists') }}</span>
							</label>
							<label class="with-checkbox">
								<input v-model="settings.removeDuplicateArtists" type="checkbox" />
								<span class="checkbox-text">{{ $t('settings.other.removeDuplicateArtists') }}</span>
							</label>
							<label class="with-checkbox">
								<input v-model="settings.tags.savePlaylistAsCompilation" type="checkbox" />
								<span class="checkbox-text">{{ $t('settings.other.savePlaylistAsCompilation') }}</span>
							</label>
							<label class="with-checkbox">
								<input v-model="settings.tags.useNullSeparator" type="checkbox" />
								<span class="checkbox-text">{{ $t('settings.other.useNullSeparator') }}</span>
							</label>
							<label class="with-checkbox">
								<input v-model="settings.tags.saveID3v1" type="checkbox" />
								<span class="checkbox-text">{{ $t('settings.other.saveID3v1') }}</span>
							</label>
						</div>
					</div>
				</section>
				<section v-show="section === 'spotify'" :data-section="'spotify'">
					<div class="panel">
						<h2>{{ $t('settings.spotify.title') }}</h2>
						<p class="settings-note">
							<router-link :to="{ name: 'Spotify Features' }">{{ $t('settings.spotify.question') }}</router-link>
						</p>
						<div class="settings-grid">
							<div class="input-group">
								<p class="input-group-text">{{ $t('settings.spotify.clientID') }}</p>
								<input v-model="spotifyFeatures.clientId" type="text" />
							</div>
							<div class="input-group">
								<p class="input-group-text">{{ $t('settings.spotify.clientSecret') }}</p>
								<input v-model="spotifyFeatures.clientSecret" type="password" />
							</div>
						</div>
						<div class="input-group">
							<p class="input-group-text">Spotify Users</p>
							<input v-model="spotifyUser" type="text" />
							<p class="settings-note">Tip: you can insert here a list of Spotify Users IDs, separated by comma or space. All the public playlists by these users will be displayed in the Favorites section. A user ID is the part that comes after 'https://open.spotify.com/user/' and can be a set of alphanumeric characters or a profile name. You can also insert your own Spotify user ID as before.</p>
						</div>
						<label class="with-checkbox">
							<input v-model="spotifyFeatures.fallbackSearch" type="checkbox" />
							<span class="checkbox-text">{{ $t('settings.downloads.fallbackSearch') }}</span>
						</label>
					</div>
				</section>
				<section v-show="section === 'other'" :data-section="'other'">
					<div class="panel">
						<h2>{{ $t('settings.other.title') }}</h2>
						<label class="with-checkbox">
							<input v-model="settings.autoCheckForUpdates" type="checkbox" />
							<span class="checkbox-text">{{ $t('settings.other.autoCheckForUpdates') }}</span>
						</label>
						<div class="input-group">
							<p class="input-group-text">{{ $t('settings.other.previewVolume') }}</p>
							<div class="volume">
								<input v-model.number="modelVolume" max="100" min="0" step="1" type="range" />
								<span class="volume__value">{{ previewVolume }}%</span>
							</div>
						</div>
					</div>
				</section>
			</div>
		</div>
	</div>
</template>

<script>
import { mapActions, mapGetters } from 'vuex'
import { debounce } from 'lodash-es'

import TemplateVariablesList from '@/components/settings/TemplateVariablesList.vue'
import { getSettingsData } from '@/data/settings'
import { trackTemplateVariables } from '@/data/file-templates'

import { toast } from '@/utils/toasts'
import { socket } from '@/utils/socket'
import { flags } from '@/utils/flags'
import { copyToClipboard } from '@/utils/utils'

import { useTheme } from '@/use/theme'
import { fetchData, postToServer } from '@/utils/api'
import { getFormItem } from '@/utils/forms'

export default {
	components: {
		TemplateVariablesList
	},
	setup() {
		return useTheme()
	},
	data() {
		return {
			section: 'login',
			sections: [
				{ id: 'login', label: 'settings.login.title' },
				{ id: 'appearance', label: 'settings.appearance.title' },
				{ id: 'downloads', label: 'settings.downloads.title' },
				{ id: 'folders', label: 'settings.folders.title' },
				{ id: 'templates', label: 'settings.templates.title' },
				{ id: 'covers', label: 'settings.covers.title' },
				{ id: 'tags', label: 'settings.tags.nav' },
				{ id: 'spotify', label: 'settings.spotify.title' },
				{ id: 'other', label: 'settings.other.title' }
			],
			flags,
			currentLocale: this.$i18n.locale,
			locales: this.$i18n.availableLocales,
			settings: {
				tags: {}
			},
			lastSettings: {},
			spotifyFeatures: {},
			lastCredentials: {},
			defaultSettings: {},
			lastUser: '',
			spotifyUser: '',
			accountNum: 0,
			accounts: [],
			trackTemplateVariables
		}
	},
	computed: {
		...mapGetters({
			arl: 'getARL',
			accessToken: 'getAccessToken',
			user: 'getUser',
			isLoggedIn: 'isLoggedIn',
			clientMode: 'getClientMode',
			previewVolume: 'getPreviewVolume',
			hasSlimDownloads: 'getSlimDownloads',
			hasSlimSidebar: 'getSlimSidebar',
			showBitrateTags: 'getShowBitrateTags',
			showSearchButton: 'getShowSearchButton',
		}),
		currentFlag() {
			return flags[this.currentLocale]
		},
		modelVolume: {
			get() {
				return this.previewVolume
			},
			set: debounce(function (value) {
				this.setPreviewVolume(value)
			}, 20)
		},
		modelSlimDownloads: {
			get() {
				return this.hasSlimDownloads
			},
			set(wantSlimDownloads) {
				this.setSlimDownloads(wantSlimDownloads)
			}
		},
		modelSlimSidebar: {
			get() {
				return this.hasSlimSidebar
			},
			set(wantSlimSidebar) {
				this.setSlimSidebar(wantSlimSidebar)
			}
		},
		modelShowBitrateTags: {
			get() {
				return this.showBitrateTags
			},
			set(wantShowBitrateTags) {
				this.setShowBitrateTags(wantShowBitrateTags)
			}
		},
		modelShowSearchButton: {
			get() {
				return this.showSearchButton
			},
			set(wantShowSearchButton) {
				this.setShowSearchButton(wantShowSearchButton)
			}
		},
		pictureHref() {
			// Default image: https://e-cdns-images.dzcdn.net/images/user/125x125-000000-80-0-0.jpg
			return `https://e-cdns-images.dzcdn.net/images/user/${this.user.picture}/125x125-000000-80-0-0.jpg`
		},
		userLicense() {
			if (this.user.can_stream_lossless) return "Hi-Fi"
			else if (this.user.can_stream_hq) return "Premium"
			else return "Free"
		}
	},
	async mounted() {
		const { settingsData, defaultSettingsData, spotifyCredentials } = await getSettingsData()

		this.defaultSettings = defaultSettingsData
		this.initSettings(settingsData, spotifyCredentials)

		// TODO Move in store
		const storedAccountNum = localStorage.getItem('accountNum')

		if (storedAccountNum) {
			this.accountNum = storedAccountNum
		}

		// TODO Move in store
		const spotifyUser = localStorage.getItem('spotifyUser')

		if (spotifyUser) {
			this.lastUser = spotifyUser
			this.spotifyUser = spotifyUser
			socket.emit('update_userSpotifyPlaylists', spotifyUser)
		}

		socket.on('updateSettings', this.updateSettings)
		// socket.on('accountChanged', this.accountChanged)
		socket.on('familyAccounts', this.initAccounts)
		if (this.clientMode) {
			window.api.receive('downloadFolderSelected', this.downloadFolderSelected)
			window.api.receive('applogin_arl', this.loggedInViaDeezer)
		}

		this.$on('hook:destroyed', () => {
			socket.off('updateSettings')
			// socket.off('accountChanged')
			socket.off('familyAccounts')
		})
	},
	methods: {
		...mapActions({
			dispatchARL: 'setARL',
			dispatchAccessTocken: 'setAccessToken',
			dispatchUser: 'setUser',
			removeARL: 'removeARL',
			setPreviewVolume: 'setPreviewVolume',
			setSlimDownloads: 'setSlimDownloads',
			setSlimSidebar: 'setSlimSidebar',
			setShowBitrateTags: 'setShowBitrateTags',
			setShowSearchButton: 'setShowSearchButton',
			dispatchLogout: 'logout',
			dispatchLogin: 'login',
			setSpotifyUserId: 'setSpotifyUserId',
			refreshSpotifyStatus: 'refreshSpotifyStatus'
		}),
		openSection(id) {
			this.section = id

			// Beside the sections the menu is always in view, so a new one starts at its top.
			// In a small window the menu scrolls along: leave it under the mouse.
			if (getComputedStyle(this.$refs.nav).position === 'sticky') {
				document.getElementById('content').scrollTo(0, 0)
			}
		},
		onTemplateVariableClick(templateName) {
			copyToClipboard(templateName)
			toast(`Copied ${templateName} to clipboard!`)
		},
		revertSettings() {
			this.settings = JSON.parse(JSON.stringify(this.lastSettings))
		},
		revertCredentials() {
			this.spotifyCredentials = JSON.parse(JSON.stringify(this.lastCredentials))
			this.spotifyUser = (' ' + this.lastUser).slice(1)
		},
		copyARLtoClipboard() {
			const copyText = this.$refs.loginInput

			copyText.setAttribute('type', 'text')
			copyText.select()
			copyText.setSelectionRange(0, 99999)
			document.execCommand('copy')
			copyText.setAttribute('type', 'password')

			toast(this.$t('settings.toasts.ARLcopied'), 'assignment')
		},
		changeLocale(newLocale) {
			this.$i18n.locale = newLocale
			this.currentLocale = newLocale
			localStorage.setItem('locale', newLocale)
		},
		saveSettings() {
			this.lastSettings = JSON.parse(JSON.stringify(this.settings))
			this.lastCredentials = JSON.parse(JSON.stringify(this.spotifyFeatures))

			let changed = false

			if (this.lastUser !== this.spotifyUser) {
				// force cloning without linking
				this.lastUser = (' ' + this.spotifyUser).slice(1)
				localStorage.setItem('spotifyUser', this.lastUser)
				this.setSpotifyUserId(this.lastUser)
				changed = true
			}

			socket.emit('saveSettings', {
				settings: this.lastSettings,
				spotifySettings: this.lastCredentials,
				spotifyUser: changed ? this.lastUser : false
			})

			// this.refreshSpotifyStatus()
		},
		selectDownloadFolder() {
			window.api.send('selectDownloadFolder', this.settings.downloadLocation)
		},
		downloadFolderSelected(folder) {
			this.$set(this.settings, 'downloadLocation', folder)
		},
		loadSettings(data) {
			this.lastSettings = JSON.parse(JSON.stringify(data))
			this.settings = JSON.parse(JSON.stringify(data))
		},
		loadCredentials(credentials) {
			this.lastCredentials = JSON.parse(JSON.stringify(credentials))
			this.spotifyFeatures = JSON.parse(JSON.stringify(credentials))
		},
		loggedInViaDeezer(arl) {
			this.dispatchARL({ arl })
			// this.login()
			// const res = await fetchData('login', { arl, force: true, child: this.accountNum })
		},
		async login(arl, force = false) {
			toast(this.$t('toasts.loggingIn'), 'loading', false, 'login-toast')
			const data = await postToServer('loginArl', { arl, force, child: this.accountNum })
			const { status, user, childs, currentChild } = data
			this.accounts = childs
			this.accountNum = currentChild
			switch (status) {
				case 1:
				case 3:
					// Login ok
					toast(this.$t('toasts.loggedIn'), 'done', true, 'login-toast')
					this.dispatchLogin(data)
					break
				case 2:
					// Already logged in
					toast(this.$t('toasts.alreadyLogged'), 'done', true, 'login-toast')
					this.dispatchUser(user)
					break
				case 0:
					// Login failed
					toast(this.$t('toasts.loginFailed'), 'close', true, 'login-toast')
					this.removeARL()
					break
				case -1:
					toast(this.$t('toasts.deezerNotAvailable'), 'close', true, 'login-toast')
			}
		},
		loginButton() {
			const newArl = this.$refs.loginInput.value.trim()

			if (newArl && newArl !== this.arl) {
				this.login(newArl, true)
			}
		},
		async loginWithCredentials() {
			const fromLoginForm = getFormItem(this.$refs.loginWithCredentialsForm)

			const { email } = fromLoginForm('email')
			const { password } = fromLoginForm('password')

			if (!email || !password) return

			toast(this.$t('toasts.loggingIn'), 'loading', false, 'login-toast')

			const { accessToken, arl } = await postToServer('loginEmail', {
				email,
				password,
				accessToken: this.accessToken
			})

			if (accessToken !== this.accessToken) this.dispatchAccessTocken({ accessToken })
			if (arl) this.login(arl)
			else toast(this.$t('toasts.loginFailed'), 'close', true, 'login-toast')
		},
		appLogin() {
			window.api.send('applogin')
		},
		async changeAccount() {
			const [user, accountNum] = await fetchData('changeAccount', { child: this.accountNum }, 'POST')

			this.accountChanged(user, accountNum)
		},
		accountChanged(user, accountNum) {
			this.$refs.username.innerText = user.name
			this.$refs.userpicture.src = `https://e-cdns-images.dzcdn.net/images/user/${user.picture}/125x125-000000-80-0-0.jpg`
			this.accountNum = accountNum

			localStorage.setItem('accountNum', this.accountNum)
		},
		initAccounts(accounts) {
			this.accounts = accounts
		},
		async logout() {
			const result = await postToServer('logout')
			console.log(result)
			if (result.logged_out) {
				toast(this.$t('toasts.loggedOut'), 'done', true, 'login-toast')
				this.dispatchLogout()
			}
		},
		initSettings(settings, credentials) {
			// this.loadDefaultSettings()
			this.loadSettings(settings)
			this.loadCredentials(credentials)

			toast(this.$t('settings.toasts.init'), 'settings')
		},
		updateSettings(data) {
			const { settings: newSettings, spotifySettings: newCredentials } = data
			this.loadSettings(newSettings)
			this.loadCredentials(newCredentials)

			toast(this.$t('settings.toasts.update'), 'settings')

			this.refreshSpotifyStatus()
		},
		resetToDefault() {
			const wantsToReset = confirm(this.$t('settings.resetMessage'))

			if (!wantsToReset) return

			this.settings = JSON.parse(JSON.stringify(this.defaultSettings))
			toast(this.$t('settings.toasts.reset'), 'settings')
		},
		canDownload(bitrate) {
			if (!this.user.id) return false
			if (this.settings.feelingLucky) return true
			if (this.user.id && bitrate == 1) return true
			if (this.user.can_stream_hq && bitrate == 3) return true
			if (this.user.can_stream_lossless && bitrate == 9) return true
			return false
		}
	}
}
</script>

<style scoped>
.settings-header {
	position: sticky;
	z-index: 6;
	top: 0;
	display: flex;
	flex-wrap: wrap;
	align-items: center;
	gap: 10px;
	padding: 8px 0 16px;
	background: var(--bg);
	box-shadow: 0 -8px 0 var(--bg); /* covers the padding above the page */
}
.settings-header h1 {
	flex: 1;
}

.settings-body {
	display: grid;
	grid-template-columns: 180px minmax(0, 1fr);
	gap: 24px;
}
.settings-nav {
	position: sticky;
	top: 62px; /* the height of the header: any more pushes it down, but only beside a taller section */
	display: flex;
	flex-direction: column;
	gap: 2px;
	align-self: start;
}
.settings-nav button {
	padding: 9px 12px;
	border: 0;
	border-radius: 10px;
	background: none;
	color: var(--ink-soft);
	font: 600 15px var(--font-body);
	text-align: left;
	cursor: pointer;
}
.settings-nav button:hover {
	background: var(--panel-2);
	color: var(--ink);
}
.settings-nav button[aria-current] {
	background: var(--panel-3);
	color: var(--ink);
}
/* The queue takes room too, so this one is about small windows only */
@media (max-width: 860px) {
	.settings-body {
		grid-template-columns: minmax(0, 1fr);
		gap: 16px;
	}
	.settings-nav {
		position: static;
		flex-flow: row wrap;
	}
}

.settings-sections .panel {
	margin-bottom: 16px;
}
.settings-sections h2 {
	margin-bottom: 14px;
}
.settings-grid {
	display: grid;
	grid-template-columns: repeat(auto-fill, minmax(260px, 1fr));
	gap: 14px 18px;
	margin-bottom: 18px;
}
.settings-grid--small {
	grid-template-columns: repeat(auto-fill, minmax(190px, 1fr));
}
.settings-grid:last-child {
	margin-bottom: 0;
}

.with-checkbox {
	display: flex;
	align-items: flex-start;
	gap: 10px;
	cursor: pointer;
}
.with-checkbox .checkbox-text {
	line-height: 19px;
	user-select: none;
}
.with-checkbox + .input-group,
.input-group + .input-group,
.input-group + .with-checkbox {
	margin-top: 14px;
}
.settings-grid > .input-group,
.settings-grid > .with-checkbox {
	margin-top: 0;
}
.input-group-text {
	margin-bottom: 6px;
	color: var(--ink-soft);
	font-size: 14px;
	font-weight: 600;
}
.input-with-button {
	display: flex;
	flex-wrap: wrap;
	gap: 8px;
}
.input-with-button input {
	flex: 1 1 200px;
	width: auto;
	min-width: 0;
}
.input-with-button .btn {
	height: 42px;
}
.settings-note {
	margin: 8px 0 12px;
	color: var(--ink-faint);
	font-size: 14px;
}
.settings-warning {
	margin-top: 6px;
	color: var(--amber);
	font-size: 14px;
}
.volume {
	display: flex;
	align-items: center;
	gap: 14px;
	max-width: 420px;
}
.volume__value {
	flex: none;
	width: 5ch;
	font-variant-numeric: tabular-nums;
	text-align: right;
}

#logged_in_info {
	display: flex;
	flex-wrap: wrap;
	align-items: center;
	gap: 18px;
}
#settings_picture {
	width: 84px;
	height: 84px;
	border-radius: 50%;
	background: var(--panel-2);
}
.user_info {
	flex: 1;
}

.theme-picker {
	display: grid;
	grid-template-columns: repeat(auto-fill, minmax(96px, 1fr));
	gap: 14px 12px;
}
.theme-picker button {
	border: 0;
	background: none;
	color: var(--ink);
	font: 600 13.5px var(--font-body);
	text-align: left;
	cursor: pointer;
}
.theme-picker button:focus-visible {
	outline: none;
}
.theme-picker__tile {
	display: grid;
	height: 58px;
	margin-bottom: 6px;
	border: 2px solid var(--line);
	border-radius: 12px;
	background: var(--bg);
	place-items: center;
}
.theme-picker__tile > span {
	display: flex;
	align-items: center;
	justify-content: center;
	gap: 4px;
	width: 62%;
	height: 26px;
	border-radius: 7px;
	background: var(--panel-2);
}
.theme-picker__tile i {
	width: 9px;
	height: 12px;
	border-radius: 3px;
	background: var(--ink);
}
.theme-picker__tile i:nth-child(1) {
	background: var(--accent);
}
.theme-picker__tile i:nth-child(2) {
	background: var(--link);
}
.theme-picker button[aria-checked='true'] .theme-picker__tile,
.theme-picker button:focus-visible .theme-picker__tile {
	border-color: var(--link);
	box-shadow: 0 0 0 2px var(--link);
}
</style>
