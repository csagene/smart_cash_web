import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  OnDestroy,
  OnInit,
  ViewChild,
  inject,
  input,
  signal,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { BrandConfigService } from '../../core/config/brand-config.service';
import {
  CreditApplicationStatus,
  ScvdFixationOrderDto,
} from '../../core/models/smart-cash-api.models';
import { SmartCashApiService } from '../../core/network/smart-cash-api.service';
import { extractApiErrorMessage } from '../../core/security/auth.service';
import { formatCurrencyMzn, formatDateTime } from '../../core/utils/formatters';

type ApprovalStep = 'BIOMETRICS' | 'REVIEW' | 'OTP' | 'DONE';

/**
 * Fluxo Real de Aprovação Expressa do FAE (`/aprovacao/:token`).
 * Zero mocks: comunica directamente com `WebApprovalOtpController`:
 *   1. POST /api/v1/web-approval/{token}/verify-biometrics (com foto real da câmara ou upload)
 *   2. POST /api/v1/web-approval/{token}/request-otp
 *   3. POST /api/v1/web-approval/{token}/confirm-otp
 */
@Component({
  selector: 'app-public-web-approval-page',
  standalone: true,
  imports: [
    FormsModule,
    RouterLink,
    MatButtonModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    MatProgressBarModule,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="min-h-screen bg-brand-surface flex flex-col items-center justify-center p-4 sm:p-8">
      <div class="w-full max-w-xl space-y-5">
        <div class="flex items-center justify-between">
          <div class="flex items-center gap-3">
            <div class="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-primary text-white">
              <mat-icon>account_balance</mat-icon>
            </div>
            <div>
              <p class="font-display text-base font-bold text-brand-ink">{{ brand().institutionName }}</p>
              <p class="text-xs text-brand-muted">Aprovação Segura de Crédito FAE</p>
            </div>
          </div>

          <a routerLink="/dashboard" class="text-xs font-semibold text-brand-primary hover:underline flex items-center gap-1">
            <mat-icon class="!text-[16px] !w-4 !h-4">arrow_back</mat-icon>
            Voltar
          </a>
        </div>

        <section class="rounded-3xl border border-brand-border bg-white p-6 sm:p-8 shadow-sm space-y-6 overflow-hidden">
          @if (loading()) {
            <mat-progress-bar mode="indeterminate" class="!-mx-8 !-mt-8 !mb-2"></mat-progress-bar>
          }

          <!-- Indicador de Etapas -->
          <div class="grid grid-cols-3 gap-2 text-center text-xs font-semibold">
            <div
              class="rounded-xl py-2 px-2"
              [class]="step() === 'BIOMETRICS' ? 'bg-brand-primary text-white' : 'bg-brand-soft text-brand-primary'"
            >
              1. Biometria SCVD
            </div>
            <div
              class="rounded-xl py-2 px-2"
              [class]="
                step() === 'REVIEW'
                  ? 'bg-brand-primary text-white'
                  : step() === 'OTP' || step() === 'DONE'
                    ? 'bg-brand-soft text-brand-primary'
                    : 'bg-brand-surface text-brand-muted'
              "
            >
              2. Pedidos SCVD
            </div>
            <div
              class="rounded-xl py-2 px-2"
              [class]="
                step() === 'OTP' || step() === 'DONE'
                  ? 'bg-brand-primary text-white'
                  : 'bg-brand-surface text-brand-muted'
              "
            >
              3. Confirmação OTP
            </div>
          </div>

          @if (errorMessage()) {
            <div class="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-800">
              {{ errorMessage() }}
            </div>
          }

          <!-- Passo 1: Captura Facial Real -> SCVD -->
          @if (step() === 'BIOMETRICS') {
            <div class="space-y-4">
              <div class="text-center">
                <h1 class="font-display text-xl font-bold text-brand-ink">
                  Validação Biométrica Facial (SCVD)
                </h1>
                <p class="mt-1 text-xs text-brand-muted">
                  Token <span class="font-mono">{{ token() }}</span> · A imagem capturada é enviada ao SCVD via <code class="font-mono">/web-approval/&#123;token&#125;/verify-biometrics</code>.
                </p>
              </div>

              <mat-form-field appearance="outline" class="w-full">
                <mat-label>NUIT do Beneficiário FAE (opcional se já associado ao token)</mat-label>
                <input matInput maxlength="9" [(ngModel)]="faeNuit" placeholder="Ex: 104892371" />
              </mat-form-field>

              <!-- Pré-visualização de câmara ou foto capturada -->
              <div class="rounded-2xl border border-brand-border bg-brand-surface p-4 flex flex-col items-center gap-3">
                @if (cameraActive()) {
                  <video
                    #videoRef
                    autoplay
                    playsinline
                    class="w-full max-w-sm rounded-xl border border-brand-border bg-black"
                  ></video>
                  <button mat-flat-button color="primary" type="button" (click)="capturePhotoFromCamera()">
                    <mat-icon class="mr-1">photo_camera</mat-icon>
                    Capturar Selfie Facial
                  </button>
                } @else if (capturedImageDataUrl()) {
                  <img
                    [src]="capturedImageDataUrl()"
                    alt="Captura facial"
                    class="w-48 h-48 object-cover rounded-2xl border-2 border-brand-primary"
                  />
                  <button mat-stroked-button type="button" (click)="capturedImageDataUrl.set('')">
                    Capturar Novamente
                  </button>
                } @else {
                  <div class="flex flex-wrap justify-center gap-2.5 py-4">
                    <button mat-flat-button color="primary" type="button" (click)="startCamera()">
                      <mat-icon class="mr-1">videocam</mat-icon>
                      Activar Câmara Frontal
                    </button>

                    <label
                      class="inline-flex items-center gap-1.5 rounded-xl border border-brand-border bg-white px-4 py-2 text-xs font-semibold text-brand-ink cursor-pointer hover:bg-brand-soft/60"
                    >
                      <mat-icon class="!text-[18px] text-brand-primary">upload</mat-icon>
                      Carregar Foto Facial
                      <input type="file" accept="image/*" class="hidden" (change)="onSelectPhotoFile($event)" />
                    </label>
                  </div>
                }
              </div>

              <button
                mat-flat-button
                color="primary"
                class="!w-full !h-12 !rounded-xl"
                [disabled]="!capturedImageDataUrl() || loading()"
                (click)="submitBiometrics()"
              >
                <mat-icon class="mr-1">verified_user</mat-icon>
                Validar Biometria no SCVD
              </button>
            </div>
          }

          <!-- Passo 2: Revisão dos Pedidos Carregados do SCVD -->
          @if (step() === 'REVIEW') {
            <div class="space-y-4">
              <div>
                <h2 class="font-display text-lg font-bold text-brand-ink">
                  Pedidos de Fixação Obtidos do SCVD
                </h2>
                <p class="text-xs text-brand-muted">
                  Processo <span class="font-mono font-semibold">{{ applicationId() }}</span> · Biometria SCVD confirmada.
                </p>
              </div>

              <div class="space-y-3">
                @for (ord of scvdOrders(); track ord.scvdOrderId) {
                  <div class="rounded-2xl border border-brand-border bg-brand-surface p-4 text-xs space-y-1.5">
                    <div class="flex items-center justify-between">
                      <span class="font-mono font-bold text-brand-primary">{{ ord.scvdOrderId }}</span>
                      <span class="font-semibold text-brand-ink">{{ ord.status }}</span>
                    </div>
                    <p class="font-display text-base font-bold text-brand-ink tabular-nums">
                      {{ formatCurrencyMzn(ord.requestedAmountMzn) }} · {{ ord.termMonths }} meses
                    </p>
                    <p class="text-brand-muted">
                      Prestação: {{ formatCurrencyMzn(ord.monthlyInstallmentMzn) }}/mês · {{ formatDateTime(ord.submittedAt) }}
                    </p>
                  </div>
                } @empty {
                  <div class="rounded-xl border border-brand-border bg-brand-surface p-4 text-xs text-brand-muted">
                    Sessão desbloqueada para o processo {{ applicationId() }}. Escolha abaixo a sua decisão para solicitar o OTP.
                  </div>
                }
              </div>

              <div class="flex flex-col sm:flex-row gap-3 pt-2">
                <button
                  mat-flat-button
                  color="primary"
                  class="!flex-1 !rounded-xl !h-11"
                  [disabled]="loading()"
                  (click)="requestOtp('APPROVE')"
                >
                  <mat-icon class="mr-1">check_circle</mat-icon>
                  Aprovar (Pedir OTP)
                </button>
                <button
                  mat-stroked-button
                  class="!flex-1 !rounded-xl !h-11 !border-rose-300 !text-rose-700"
                  [disabled]="loading()"
                  (click)="requestOtp('REJECT')"
                >
                  <mat-icon class="mr-1">cancel</mat-icon>
                  Rejeitar (Pedir OTP)
                </button>
              </div>
            </div>
          }

          <!-- Passo 3: Confirmação OTP -->
          @if (step() === 'OTP') {
            <div class="space-y-4">
              <div class="rounded-xl bg-brand-soft border border-brand-primary/20 p-4 text-xs text-brand-ink space-y-1">
                <p class="font-semibold">{{ otpInfoMessage() }}</p>
                @if (devPreviewOtp()) {
                  <p class="font-mono text-brand-primary font-bold">
                    Código devolvido pela API (devPreviewOtp): {{ devPreviewOtp() }}
                  </p>
                }
              </div>

              <mat-form-field appearance="outline" class="w-full">
                <mat-label>Código OTP de 6 dígitos</mat-label>
                <input matInput maxlength="6" [(ngModel)]="otpInput" placeholder="000000" />
              </mat-form-field>

              <button
                mat-flat-button
                color="primary"
                class="!w-full !rounded-xl !h-11"
                [disabled]="loading() || otpInput.trim().length < 6"
                (click)="confirmOtp()"
              >
                Confirmar OTP & Enviar Decisão ao SCVD
              </button>
            </div>
          }

          <!-- Concluído -->
          @if (step() === 'DONE') {
            <div class="text-center py-6 space-y-3">
              <div class="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
                <mat-icon class="!text-[34px] !w-8 !h-8">task_alt</mat-icon>
              </div>
              <h2 class="font-display text-xl font-bold text-brand-ink">
                Decisão Confirmada no SCVD
              </h2>
              <p class="text-sm text-brand-muted">
                Estado final devolvido pela API: <strong class="font-mono text-brand-primary">{{ finalStatus() }}</strong>
              </p>
              <a mat-stroked-button routerLink="/credits" class="!rounded-xl !mt-2">
                Voltar aos Pedidos
              </a>
            </div>
          }
        </section>
      </div>
    </div>
  `,
})
export class PublicWebApprovalPageComponent implements OnInit, OnDestroy {
  readonly token = input.required<string>();

  @ViewChild('videoRef') videoRef?: ElementRef<HTMLVideoElement>;

  private readonly route = inject(ActivatedRoute);
  private readonly brandService = inject(BrandConfigService);
  private readonly api = inject(SmartCashApiService);

  readonly brand = this.brandService.config;
  readonly step = signal<ApprovalStep>('BIOMETRICS');
  readonly loading = signal(false);
  readonly errorMessage = signal('');

  readonly cameraActive = signal(false);
  readonly capturedImageDataUrl = signal('');
  readonly applicationId = signal('');
  readonly scvdOrders = signal<ScvdFixationOrderDto[]>([]);
  readonly otpInfoMessage = signal('');
  readonly devPreviewOtp = signal('');
  readonly finalStatus = signal<CreditApplicationStatus | ''>('');

  faeNuit = '';
  otpInput = '';

  private mediaStream: MediaStream | null = null;

  readonly formatCurrencyMzn = formatCurrencyMzn;
  readonly formatDateTime = formatDateTime;

  ngOnInit(): void {
    const queryNuit = this.route.snapshot.queryParamMap.get('nuit');
    if (queryNuit) {
      this.faeNuit = queryNuit;
    }
  }

  ngOnDestroy(): void {
    this.stopCamera();
  }

  async startCamera(): Promise<void> {
    this.errorMessage.set('');
    try {
      this.mediaStream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 } },
        audio: false,
      });
      this.cameraActive.set(true);
      setTimeout(() => {
        if (this.videoRef?.nativeElement && this.mediaStream) {
          this.videoRef.nativeElement.srcObject = this.mediaStream;
        }
      });
    } catch {
      this.errorMessage.set(
        'Não foi possível aceder à câmara frontal. Utilize a opção "Carregar Foto Facial".'
      );
    }
  }

  capturePhotoFromCamera(): void {
    const video = this.videoRef?.nativeElement;
    if (!video) {
      return;
    }
    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth || 640;
    canvas.height = video.videoHeight || 480;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
      this.capturedImageDataUrl.set(canvas.toDataURL('image/jpeg', 0.9));
    }
    this.stopCamera();
  }

  onSelectPhotoFile(event: Event): void {
    const file = (event.target as HTMLInputElement).files?.[0];
    if (!file) {
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        this.capturedImageDataUrl.set(reader.result);
      }
    };
    reader.readAsDataURL(file);
  }

  submitBiometrics(): void {
    const img = this.capturedImageDataUrl();
    if (!img) {
      return;
    }

    this.loading.set(true);
    this.errorMessage.set('');

    this.api
      .verifyWebApprovalBiometrics(this.token(), {
        facialImageBase64: img,
        livenessPassed: true,
        faeNuit: this.faeNuit.trim() || undefined,
      })
      .subscribe({
        next: (res) => {
          this.loading.set(false);
          if (res.data) {
            this.applicationId.set(res.data.applicationId);
            this.scvdOrders.set(res.data.scvdFixationOrders ?? []);
          }
          this.step.set('REVIEW');
        },
        error: (err) => {
          this.loading.set(false);
          this.errorMessage.set(extractApiErrorMessage(err));
        },
      });
  }

  requestOtp(decision: 'APPROVE' | 'REJECT'): void {
    this.loading.set(true);
    this.errorMessage.set('');

    this.api.requestWebApprovalOtp(this.token(), decision).subscribe({
      next: (res) => {
        this.loading.set(false);
        this.otpInfoMessage.set(res.message);
        this.devPreviewOtp.set(res.data?.devPreviewOtp ?? '');
        this.otpInput = '';
        this.step.set('OTP');
      },
      error: (err) => {
        this.loading.set(false);
        this.errorMessage.set(extractApiErrorMessage(err));
      },
    });
  }

  confirmOtp(): void {
    this.loading.set(true);
    this.errorMessage.set('');

    this.api.confirmWebApprovalOtp(this.token(), this.otpInput.trim()).subscribe({
      next: (res) => {
        this.loading.set(false);
        this.finalStatus.set(res.data?.finalStatus ?? '');
        this.step.set('DONE');
      },
      error: (err) => {
        this.loading.set(false);
        this.errorMessage.set(extractApiErrorMessage(err));
      },
    });
  }

  private stopCamera(): void {
    this.mediaStream?.getTracks().forEach((track) => track.stop());
    this.mediaStream = null;
    this.cameraActive.set(false);
  }
}
