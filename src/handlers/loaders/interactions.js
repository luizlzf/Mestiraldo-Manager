
import { readdir } from 'fs/promises';
import { join } from 'path';
import { fileURLToPath, pathToFileURL } from 'url';
import { dirname } from 'path';
import { logger } from '../../utils/logger.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const interactionTypes = [
  { collection: 'buttons', folder: 'buttons' },
  { collection: 'selectMenus', folder: 'selectMenus' },
  { collection: 'modals', folder: 'modals' }
];

async function getAllInteractionFiles(directory, fileList = []) {
  const entries = await readdir(directory, { withFileTypes: true });

  for (const entry of entries) {
    const entryPath = join(directory, entry.name);

    if (entry.isDirectory()) {
      await getAllInteractionFiles(entryPath, fileList);
    } else if (entry.isFile() && entry.name.endsWith('.js')) {
      fileList.push(entryPath);
    }
  }

  return fileList;
}

export default async (client) => {
  const interactionsPath = join(__dirname, '../../interactions');

  for (const type of interactionTypes) {
    const typePath = join(interactionsPath, type.folder);

    try {
      const interactionFiles = await getAllInteractionFiles(typePath);

      logger.info(
        `Found ${interactionFiles.length} files in ${type.folder}`
      );

      let loadedCount = 0;

      for (const filePath of interactionFiles) {
        const relativePath = filePath
          .slice(interactionsPath.length + 1)
          .replace(/\\/g, '/');

        try {
          const module = await import(pathToFileURL(filePath).href);
          const moduleExport = module.default;

          const interactions = Array.isArray(moduleExport)
            ? moduleExport
            : [moduleExport];

          for (const interaction of interactions) {
            if (
              !interaction?.name ||
              typeof interaction.execute !== 'function'
            ) {
              logger.warn(`Invalid interaction: ${relativePath}`);
              continue;
            }

            client[type.collection].set(
              interaction.name,
              interaction
            );

            loadedCount++;

            logger.info(
              `Loaded ${type.collection}: ${interaction.name}`
            );
          }
        } catch (error) {
          logger.error(
            `Failed to load ${relativePath}:`,
            error
          );
        }
      }

      logger.info(
        `Loaded ${loadedCount} ${type.collection}`
      );

    } catch (error) {
      logger.error(
        `Failed to scan ${type.folder}:`,
        error
      );
    }
  }
};
