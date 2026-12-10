import { readFileSync, writeFileSync } from "node:fs";
import { Data, NtExecutable, NtExecutableResource, Resource } from "resedit";

const [source, destination, icon, version] = process.argv.slice(2);
const executable = NtExecutable.from(readFileSync(source), { ignoreCert: true });
const resources = NtExecutableResource.from(executable);
const artwork = Data.IconFile.from(readFileSync(icon)).icons.map(item => item.data);
const groups = Resource.IconGroupEntry.fromEntries(resources.entries);
const versions = Resource.VersionInfo.fromEntries(resources.entries);
if (!groups.length || !versions.length) throw new Error("Missing Electron icon or version resources.");

for (const { id, lang } of groups) {
  Resource.IconGroupEntry.replaceIconsForResource(resources.entries, id, lang, artwork);
}
for (const entry of versions) {
  entry.setFileVersion(version);
  entry.setProductVersion(version);
  for (const locale of entry.getAllLanguagesForStringValues()) {
    entry.setStringValues(locale, {
      CompanyName: "Mob",
      FileDescription: "Mob",
      InternalName: "Mob",
      OriginalFilename: "Mob.exe",
      ProductName: "Mob"
    });
  }
  entry.outputToResourceEntries(resources.entries);
}
resources.outputResource(executable);
writeFileSync(destination, Buffer.from(executable.generate()));
