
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
  { collection: 'modals', folder: 'models' }
];

async function getAllInteractionFiles(directory, fileList = []) {
  const entries = await readdir(directory, { withFileTypes: true });

  for (const entry of entries) {
    const entryPath = join(directory, entry.name);

    if (entry.isDirectory()) {
      await getAllInteractionFiles(entryPath, fileList);
    } else if (entry.name.endsWith('.js')) {
      fileList.push(entryPath);
    }
  }

  return fileList;
}

export default async (client) => {
  try {
    const interactionsPath = join(__dirname, '../../Interactions');

    for (const type of interactionTypes) {
      const typePath = join(interactionsPath, type.folder);

      try {
        const interactionFiles = await getAllInteractionFiles(typePath);
        let loadedCount = 0;

        for (const filePath of interactionFiles) {
          const relativePath = filePath
            .slice(interactionsPath.length + 1)
            .replace(/\\/g, '/');

          const fileName = relativePath.split('/').pop();

          try {
            const module = await import(pathToFileURL(filePath).href);
            const moduleExport = module.default;
            const interactions = Array.isArray(moduleExport)
              ? moduleExport
              : [moduleExport];

            for (const interaction of interactions) {
              if (!interaction?.name || !interaction?.execute) {
                logger.warn(
                  `Interaction ${relativePath} in ${type.collection} is missing required properties.`
                );
                continue;
              }

              client[type.collection].set(interaction.name, interaction);
              loadedCount += 1;

              logger.info(
                `Loaded ${type.collection.slice(0, -1)}: ${interaction.name} (${fileName})`
              );
            }
          } catch (error) {
            logger.error(
              `Error loading interaction ${relativePath} in ${type.collection}:`,
              error
            );
          }
        }

        logger.info(`Loaded ${loadedCount} ${type.collection}`);
      } catch (error) {
        if (error.code !== 'ENOENT') {
          logger.error(`Error loading ${type.collection}:`, error);
        } else {
          logger.debug(
            `No ${type.folder} directory found, skipping...`
          );
        }
      }
    }
  } catch (error) {
    logger.error('Error loading interactions:', error);
  }
};
