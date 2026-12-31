import {formatBytes, formatDisk, formatRate, hasUsage} from '../../features/system/performance.js';
import type {PerformanceMonitor} from '../../features/system/performance-service.js';
import type {PerformanceSnapshot} from '../../features/system/performance-service.types.js';
import {fixedDecimal, percentLabel} from '../../shared/format.js';
import {Disposables} from '../../shared/disposables.js';
import type {IslandHandle} from '../../shared/island-handle.types.js';
import {column, row} from '../../shared/ui/layout.js';
import {whileMapped} from '../../shared/ui/lifecycle.js';
import type {Component} from '../../shared/ui/lifecycle.types.js';
import {MetricCard} from './metric-card.js';
import {ProcessTable} from './process-table.js';
import {t} from '../../shared/i18n/i18n.js';

export class PerformancePage implements Component {
    readonly actor = column('frodo-performance');
    readonly #disposables = new Disposables();
    readonly #cpu = new MetricCard('CPU', 'cpu', 'spark');
    readonly #memory = new MetricCard(t.performance.memory, 'memory', 'bar');
    readonly #gpu = new MetricCard('GPU', 'graphics-card', 'spark');
    readonly #disk = new MetricCard(t.performance.disk, 'hard-drives', 'bar');
    readonly #table: ProcessTable;

    constructor(monitor: PerformanceMonitor, island: IslandHandle) {
        const metrics = row('frodo-cols');
        metrics.layout_manager.homogeneous = true;
        for (const card of [this.#cpu, this.#memory, this.#gpu, this.#disk]) metrics.add_child(card.actor);
        this.actor.add_child(metrics);
        this.#table = new ProcessTable(monitor, island);
        this.actor.add_child(this.#table.actor);

        const running = new Disposables();
        this.#disposables.add(
            whileMapped(
                this.actor,
                () => {
                    running.add(
                        monitor.on('changed', () => {
                            this.#render(monitor.snapshot);
                        }),
                    );
                    monitor.start();
                    this.#render(monitor.snapshot);
                },
                () => {
                    monitor.stop();
                    running.dispose();
                    this.#table.reset();
                },
            ),
        );
        this.#render(monitor.snapshot);
    }

    #render(snapshot: PerformanceSnapshot | null): void {
        this.#renderMetrics(snapshot);
        this.#table.update(snapshot);
    }

    #renderMetrics(snapshot: PerformanceSnapshot | null): void {
        const measured = hasUsage(snapshot) ? snapshot : null;
        const cpu = this.#cpu;
        cpu.tag.text = snapshot ? t.performance.cores(snapshot.cpu.cores) : '';
        cpu.value.text = measured ? percentLabel(measured.cpu.usage * 100) : '—';
        cpu.spark.values = snapshot?.cpuHistory ?? [];
        cpu.first.text = snapshot?.cpu.mhz ? `${fixedDecimal(snapshot.cpu.mhz / 1000)} GHz` : '';
        cpu.second.text = snapshot?.cpu.celsius ? t.performance.temperature(Math.round(snapshot.cpu.celsius)) : '';

        const memory = snapshot?.memory;
        this.#memory.value.text = memory ? formatBytes(memory.usedKb * 1024) : '—';
        this.#memory.unit.text = memory ? t.performance.of(formatBytes(memory.totalKb * 1024)) : '';
        this.#memory.fill(memory ? memory.usedKb / Math.max(1, memory.totalKb) : 0);
        this.#memory.first.text = memory ? t.performance.inUse(Math.round((memory.usedKb / Math.max(1, memory.totalKb)) * 100)) : '';
        this.#memory.second.text =
            memory && memory.swapTotalKb > 0
                ? t.performance.swap(formatBytes(memory.swapUsedKb * 1024), formatBytes(memory.swapTotalKb * 1024))
                : '';

        const gpu = measured?.gpu;
        if (snapshot) this.#gpu.actor.visible = snapshot.gpu !== null;
        this.#gpu.tag.text = gpu?.driver ?? '';
        this.#gpu.value.text = gpu ? percentLabel(gpu.usage * 100) : '—';
        this.#gpu.spark.values = snapshot?.gpuHistory ?? [];
        this.#gpu.first.text = gpu ? t.performance.processSum : '';

        const disk = snapshot?.disk;
        this.#disk.tag.text = '/';
        this.#disk.value.text = disk ? formatDisk(disk.usedBytes) : '—';
        this.#disk.unit.text = disk ? t.performance.of(formatDisk(disk.totalBytes)) : '';
        this.#disk.fill(disk ? disk.usedBytes / Math.max(1, disk.totalBytes) : 0);
        this.#disk.first.text = measured?.disk ? t.performance.read(formatRate(measured.disk.readBps)) : '';
        this.#disk.second.text = measured?.disk ? t.performance.write(formatRate(measured.disk.writeBps)) : '';
    }

    destroy(): void {
        this.#disposables.dispose();
        for (const card of [this.#cpu, this.#memory, this.#gpu, this.#disk]) card.destroy();
        this.#table.destroy();
        this.actor.destroy();
    }
}
