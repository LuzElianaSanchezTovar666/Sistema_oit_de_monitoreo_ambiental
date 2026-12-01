-- Migración RF-03: Exclusividad de categorías de ubicaciones para Invernaderos
-- Normaliza de forma idempotente cualquier tipo legado ajeno al alcance agrícola.

UPDATE `ubicaciones`
SET `tipo` = 'Zona de Monitoreo'
WHERE LOWER(TRIM(`tipo`)) IN ('laboratorio', 'bioterio', 'cámara fría', 'camara fria', 'bodega', 'almacén', 'almacen', 'aula', 'oficina');
