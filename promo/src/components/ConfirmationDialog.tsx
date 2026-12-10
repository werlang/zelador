import type React from 'react';
import {colors, radii, shadow, typography, weights} from '../theme/tokens';
import {PrimaryButton, QuietButton} from './zelador/primitives';

export type ConfirmationImpactItem = {
  text: string;
  severity: 'info' | 'warning' | 'danger';
};

export type ConfirmationDialogProps = {
  mode: 'setup' | 'finish';
  items: ConfirmationImpactItem[];
  cleanup?: boolean;
  noCopyAndCleanup?: boolean;
  style?: React.CSSProperties;
};

/**
 * Recriação de Show-Confirmation (native/SessionApp.ps1:369-491):
 * título :372, intro :392, lista de impacto, aviso :426, checkbox :429-435,
 * Cancelar :453 (foco padrão :456) e botão de confirmar :459.
 */
export const ConfirmationDialog: React.FC<ConfirmationDialogProps> = ({
  mode,
  items,
  cleanup = true,
  noCopyAndCleanup = false,
  style,
}) => {
  const title = mode === 'setup' ? 'Confirmar preparação' : 'Confirmar encerramento';
  const intro =
    mode === 'setup'
      ? 'O console será aberto em uma janela separada. Confirme o impacto abaixo.'
      : 'O encerramento pode salvar o projeto, encerrar o monitor e limpar o computador.';
  const confirm = mode === 'setup' ? 'Preparar sessão' : 'Encerrar sessão';

  return (
    <div
      style={{
        width: 560,
        background: colors.paper,
        border: `1px solid ${colors.line}`,
        boxShadow: shadow.window,
        fontFamily: typography.family,
        color: colors.ink,
        ...style,
      }}
    >
      <div style={{background: colors.pine, padding: '14px 20px 12px'}}>
        <div style={{fontSize: 19, fontWeight: weights.semiBold, color: colors.onPine, lineHeight: 1.2}}>{title}</div>
        <div style={{fontSize: 11, color: colors.onPineMuted, marginTop: 3, lineHeight: 1.35}}>{intro}</div>
      </div>
      <div style={{padding: '14px 20px 10px', maxHeight: 410, overflow: 'hidden'}}>
        {items.map((item, index) => {
          const brush =
            item.severity === 'danger' ? colors.danger : item.severity === 'warning' ? colors.amber : colors.green;
          return (
            <div
              key={`${item.text}-${index}`}
              style={{display: 'grid', gridTemplateColumns: '12px minmax(0, 1fr)', marginBottom: 5}}
            >
              <div style={{width: 5, height: 5, background: brush, marginTop: 5}} />
              <div style={{fontSize: 11, lineHeight: 1.35}}>{item.text}</div>
            </div>
          );
        })}
        {cleanup ? (
          <div
            style={{
              marginTop: 6,
              background: colors.amberBg,
              border: `1px solid ${colors.amber}`,
              padding: '7px 9px',
              fontSize: 11,
              fontWeight: weights.semiBold,
              color: colors.amber,
              lineHeight: 1.35,
            }}
          >
            A limpeza do computador está incluída nesta confirmação.
          </div>
        ) : null}
        {noCopyAndCleanup ? (
          <div style={{marginTop: 10, fontSize: 11, color: colors.amber, lineHeight: 1.35}}>
            Entendo que o projeto pode ser apagado da pasta de trabalho sem uma cópia no pendrive.
          </div>
        ) : null}
      </div>
      <div
        style={{
          background: colors.putty,
          borderTop: `1px solid ${colors.line}`,
          padding: '10px 20px',
          display: 'flex',
          justifyContent: 'flex-end',
          alignItems: 'center',
          gap: 8,
        }}
      >
        <div style={{boxShadow: `0 0 0 2px ${colors.focus}`, borderRadius: radii.control}}>
          <QuietButton>Cancelar</QuietButton>
        </div>
        <PrimaryButton>{confirm}</PrimaryButton>
      </div>
    </div>
  );
};
