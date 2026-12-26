# Update app/build.gradle and CHANGELOG.md together. No arguments builds a local preview.
# -Publish uses the current changelog entry. -Notes retains the original publishing interface.
[CmdletBinding(DefaultParameterSetName='Preview')]
param(
    [Parameter(ParameterSetName='Preview')][switch]$PreviewOnly,
    [Parameter(ParameterSetName='Release', Mandatory)][switch]$Publish,
    [Parameter(ParameterSetName='Custom', Mandatory)][ValidateNotNullOrEmpty()][string]$Notes
)

$ErrorActionPreference = 'Stop'
$owner = 'JackTeacher'
$repo = "$owner/QUANGLN-GPS"
$api = "https://api.github.com/repos/$repo"
$expectedSigner = 'e6d67a285f614f2072d67ba4a30089e79a2295be30c131b8baea7334048bacb7'

Push-Location -LiteralPath $PSScriptRoot
try {
    & .\gradlew.bat --max-workers=2 assembleRelease lintRelease
    if ($LASTEXITCODE) { throw 'Android build or lint failed.' }

    $folder = Join-Path $PSScriptRoot 'app/build/outputs/apk/release'
    $metadata = Get-Content -Raw -LiteralPath "$folder/output-metadata.json" | ConvertFrom-Json
    $build = $metadata.elements[0]
    $version = $build.versionName
    $code = [int]$build.versionCode
    if ($metadata.applicationId -ne 'vn.toado.app' -or $metadata.variantName -ne 'release' -or
        $version -notmatch '^\d+\.\d+\.\d+$' -or $build.outputFile -ne 'app-release.apk') {
        throw 'Unexpected APK metadata.'
    }
    $apk = Join-Path $folder 'app-release.apk'
    $signInfo = & "$env:ANDROID_HOME\build-tools\35.0.0\apksigner.bat" verify --print-certs $apk
    if ($LASTEXITCODE -or $signInfo -notcontains "Signer #1 certificate SHA-256 digest: $expectedSigner") {
        throw 'The installed app and release must have the same signing certificate.'
    }
    $tag = "v$version"
    $name = "QUANGLN-GPS-$version-$code.apk"
    $changelog = Join-Path $PSScriptRoot 'CHANGELOG.md'
    $history = Get-Content -LiteralPath $changelog -Encoding UTF8 -Raw
    $entries = [regex]::Matches($history, '(?ms)^## (\d+\.\d+\.\d+) [^\r\n]*? (\d+)\r?\n(.*?)(?=^## |\z)')
    if (!$entries.Count -or $entries[0].Groups[1].Value -ne $version -or
        $entries[0].Groups[2].Value -ne "$code" -or !$entries[0].Groups[3].Value.Trim()) {
        throw "Add a CHANGELOG.md entry for $tag (versionCode $code) at the top before packaging."
    }
    if (!$Notes) { $Notes = $entries[0].Groups[3].Value.Trim() }
    if (!$Publish -and $PSCmdlet.ParameterSetName -ne 'Custom') {
        $preview = New-Item -ItemType Directory -Force -Path (Join-Path $PSScriptRoot 'app/build/outputs/preview')
        Copy-Item -LiteralPath $apk -Destination (Join-Path $preview.FullName "QUANGLN-GPS-$version.apk") -PassThru
        Copy-Item -LiteralPath $changelog -Destination $preview.FullName -PassThru
        return
    }
    $files = @(
        @{Name=$name; Path=$apk; Type='application/vnd.android.package-archive'}
        @{Name='CHANGELOG.md'; Path=$changelog; Type='text/markdown'}
    )
    $credential = @('protocol=https', 'host=github.com', "username=$owner", '') | git credential fill
    $password = $credential | Where-Object { $_.StartsWith('password=') } | Select-Object -First 1
    if (!$password) { throw 'Sign in to GitHub through Git Credential Manager.' }
    $headers = @{
        Authorization = 'Bearer ' + $password.Substring(9)
        Accept = 'application/vnd.github+json'
        'User-Agent' = 'QUANGLN-GPS-publisher'
    }
    $account = Invoke-RestMethod -Uri 'https://api.github.com/user' -Headers $headers
    if ($account.login -ne $owner) { throw 'Unexpected GitHub account.' }
    $releases = Invoke-RestMethod -Uri "$api/releases?per_page=100" -Headers $headers
    $draft = $null
    foreach ($release in $releases) {
        if ($release.tag_name -eq $tag) {
            if (!$release.draft) { throw "$tag is already published." }
            $draft = $release
        }
        if ($release.draft -or $release.prerelease) { continue }
        foreach ($asset in $release.assets) {
            if ($asset.name -match '^QUANGLN-GPS-(\d+\.\d+\.\d+)-(\d+)\.apk$') {
                if ($code -le [int]$Matches[2] -or [version]$version -le [version]$Matches[1]) {
                    throw 'Increase versionCode and versionName before publishing.'
                }
            }
        }
    }
    $json = 'application/json; charset=utf-8'
    if (!$draft) {
        $body = @{tag_name=$tag; name="QUANGLN GPS $tag"; body=$Notes; draft=$true} | ConvertTo-Json
        $draft = Invoke-RestMethod -Method Post -Uri "$api/releases" -Headers $headers -ContentType $json -Body $body
    }
    foreach ($existing in $draft.assets) {
        if ($existing.name -cnotin $files.Name) { throw 'Unexpected draft asset. Review the draft on GitHub.' }
    }
    foreach ($file in $files) {
        $digest = 'sha256:' + (Get-FileHash -LiteralPath $file.Path -Algorithm SHA256).Hash.ToLowerInvariant()
        $asset = $draft.assets | Where-Object { $_.name -ceq $file.Name }
        if (!$asset) {
            $upload = "https://uploads.github.com/repos/$repo/releases/$($draft.id)/assets?name=$($file.Name)"
            $asset = Invoke-RestMethod -Uri $upload -Method Post -Headers $headers -InFile $file.Path -ContentType $file.Type
        }
        if ($asset.name -cne $file.Name -or $asset.digest -ne $digest -or $asset.state -ne 'uploaded') {
            throw "Verification failed for $($file.Name). Release remains unpublished."
        }
    }
    $publishBody = @{draft=$false; prerelease=$false; make_latest='true'; body=$Notes} | ConvertTo-Json
    $result = Invoke-RestMethod -Uri "$api/releases/$($draft.id)" -Method Patch -Headers $headers -ContentType $json -Body $publishBody
    $result.html_url
    $result.assets | Select-Object -ExpandProperty browser_download_url
} finally {
    Pop-Location
}
