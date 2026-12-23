import type {ProcessSample} from '../../features/system/performance-service.types.js';
import type {SortKey} from './process-table.types.js';

export const SORTS: readonly {id: SortKey; label: string}[] = [
    {id: 'cpu', label: 'CPU'},
    {id: 'ram', label: 'RAM'},
    {id: 'gpu', label: 'GPU'},
];

export const TOP = 5;
export const GPU_FLOOR = 0.005;
export const MONITOR_APPS = ['org.gnome.SystemMonitor.desktop', 'net.nokyan.Resources.desktop', 'io.missioncenter.MissionCenter.desktop'];
export const IDLE_FOOTER =
    'Atualiza a cada 2 s enquanto esta aba está aberta. Cadeado: processo do sistema ou de outro usuário, não dá para encerrar aqui.';
export const GPU_IDLE = 'Nenhum processo usando a GPU agora';
export const GPU_UNREADABLE = 'Sem leitura de uso nesta GPU';

export const SORT_VALUE: Record<SortKey, (process: ProcessSample) => number> = {
    cpu: process => process.cpu,
    ram: process => process.ramBytes,
    gpu: process => process.gpu ?? 0,
};
