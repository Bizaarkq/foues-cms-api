import { Box, Button, Flex, Grid, Modal, Typography } from '@strapi/design-system';

import { blockName, type Components } from '../blockData';

interface BlockPickerProps {
  components: Components;
  /** Blocks the page accepts. */
  uids: string[];
  onPick: (uid: string) => void;
  onCancel: () => void;
}

export function BlockPicker({ components, uids, onPick, onCancel }: BlockPickerProps) {
  const options = uids
    .map((uid) => ({ uid, name: blockName(uid, components), description: components[uid]?.info?.description }))
    .sort((a, b) => a.name.localeCompare(b.name));

  return (
    <Modal.Root open onOpenChange={(open: boolean) => !open && onCancel()}>
      <Modal.Content>
        <Modal.Header>
          <Modal.Title>Agregar un bloque</Modal.Title>
        </Modal.Header>
        <Modal.Body>
          <Grid.Root gap={3} tag="ul">
            {options.map(({ uid, name, description }) => (
              <Grid.Item key={uid} col={6} xs={12} tag="li" alignItems="stretch">
                <Box
                  tag="button"
                  type="button"
                  onClick={() => onPick(uid)}
                  width="100%"
                  padding={4}
                  hasRadius
                  background="neutral0"
                  borderColor="neutral200"
                  cursor="pointer"
                >
                  <Flex direction="column" alignItems="flex-start" gap={1}>
                    <Typography fontWeight="bold">{name}</Typography>
                    {description && (
                      <Typography variant="pi" textColor="neutral600" textAlign="left">
                        {description}
                      </Typography>
                    )}
                  </Flex>
                </Box>
              </Grid.Item>
            ))}
          </Grid.Root>
        </Modal.Body>
        <Modal.Footer>
          <Button variant="tertiary" onClick={onCancel}>
            Cancelar
          </Button>
        </Modal.Footer>
      </Modal.Content>
    </Modal.Root>
  );
}
