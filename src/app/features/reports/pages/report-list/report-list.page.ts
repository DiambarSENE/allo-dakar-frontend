import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { IconComponent } from '../../../../shared/components/icon/icon.component';
import { StatusBadgePipe, StatusTonePipe } from '../../../../shared/pipes/status.pipe';
import { DatePipe } from '@angular/common';
import { RouterLink } from '@angular/router';

import { ReportService } from '../../services/report.service';
import { ReportResponse } from '../../../../core/models/report.model';
import { PaginationMeta } from '../../../../core/models/api.model';
import { SpinnerComponent } from '../../../../shared/components/spinner/spinner.component';
import { EmptyStateComponent } from '../../../../shared/components/empty-state/empty-state.component';
import { ErrorStateComponent } from '../../../../shared/components/error-state/error-state.component';
import { PaginationComponent } from '../../../../shared/components/pagination/pagination.component';
import { REPORT_REASON_LABELS, REPORT_STATUS_LABELS, reportStatusBadgeClass } from '../../../../shared/constants/labels';

type LoadState = 'loading' | 'success' | 'error';

@Component({
  selector: 'app-report-list',
  imports: [IconComponent, StatusBadgePipe, StatusTonePipe, DatePipe, RouterLink, SpinnerComponent, EmptyStateComponent, ErrorStateComponent, PaginationComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './report-list.page.html',
})
export class ReportListPage {
  private readonly reportService = inject(ReportService);

  protected readonly reasonLabels = REPORT_REASON_LABELS;
  protected readonly statusLabels = REPORT_STATUS_LABELS;
  protected readonly badgeClass = reportStatusBadgeClass;

  protected readonly state = signal<LoadState>('loading');
  protected readonly reports = signal<ReportResponse[]>([]);
  protected readonly pagination = signal<PaginationMeta>({ page: 0, size: 10, totalElements: 0, totalPages: 0 });

  constructor() {
    this.load(0);
  }

  protected onPageChange(page: number): void {
    this.load(page);
  }

  protected retry(): void {
    this.load(this.pagination().page);
  }

  private load(page: number): void {
    this.state.set('loading');
    this.reportService.listMine(page, 10).subscribe({
      next: ({ reports, pagination }) => {
        this.reports.set(reports);
        this.pagination.set(pagination);
        this.state.set('success');
      },
      error: () => this.state.set('error'),
    });
  }
}
