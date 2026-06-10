import { useState } from 'react';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import Swal from 'sweetalert2';
import { obtReportePacientes, obtReporteCitas } from '../servicios/api.jsx';

function Reportes() {
    const [fechaInicio, setFechaInicio] = useState('');
    const [fechaFin, setFechaFin]       = useState('');
    const [generando, setGenerando]     = useState('');

    // ── Reporte Pacientes ───────────────────────────────────────
    async function generarReportePacientes() {
        setGenerando('pacientes');
        try {
            const datos = await obtReportePacientes();

            const doc = new jsPDF({ orientation: 'landscape' });
            const hoy = new Date().toLocaleDateString('es-BO', { year: 'numeric', month: 'long', day: 'numeric' });

            // Encabezado
            doc.setFillColor(26, 60, 94);
            doc.rect(0, 0, doc.internal.pageSize.width, 32, 'F');
            doc.setTextColor(255, 255, 255);
            doc.setFontSize(22);
            doc.setFont('helvetica', 'bold');
            doc.text('MINDCARE — Centro Psiquiátrico', 14, 14);
            doc.setFontSize(13);
            doc.setFont('helvetica', 'normal');
            doc.text('Reporte de Pacientes Activos', 14, 25);
            doc.setFontSize(10);
            doc.text(`Generado: ${hoy}`, doc.internal.pageSize.width - 14, 25, { align: 'right' });

            // Tabla
            autoTable(doc, {
                startY: 40,
                head: [['ID', 'Nombre', 'Apellido', 'CI', 'Fecha Nac.', 'Género', 'Teléfono', 'Médico Asignado', 'Diagnóstico']],
                body: datos.map(p => [
                    p.id,
                    p.nombre,
                    p.apellido,
                    p.ci,
                    p.fecha_nacimiento ? new Date(p.fecha_nacimiento).toLocaleDateString('es-BO') : '—',
                    p.genero,
                    p.telefono || '—',
                    p.medico_asignado || 'Sin asignar',
                    p.diagnostico_inicial?.substring(0, 40) || '—',
                ]),
                headStyles: { fillColor: [26, 60, 94], textColor: 255, fontStyle: 'bold', fontSize: 9 },
                bodyStyles: { fontSize: 8, textColor: [50, 50, 50] },
                alternateRowStyles: { fillColor: [240, 244, 248] },
                styles: { cellPadding: 3, lineColor: [200, 210, 220], lineWidth: 0.3 },
                margin: { left: 14, right: 14 },
                didDrawPage: (data) => {
                    // Pie de página
                    const pags = doc.internal.getNumberOfPages();
                    doc.setFontSize(8);
                    doc.setTextColor(150);
                    doc.text(`Página ${data.pageNumber} de ${pags}`, doc.internal.pageSize.width / 2, doc.internal.pageSize.height - 8, { align: 'center' });
                    doc.text('MindCare — Sistema de Gestión Psiquiátrica', 14, doc.internal.pageSize.height - 8);
                }
            });

            doc.save(`reporte_pacientes_${new Date().toISOString().slice(0,10)}.pdf`);
            Swal.fire({ title: 'Reporte generado', icon: 'success', timer: 1500, showConfirmButton: false });
        } catch (_) {
            Swal.fire('Error', 'No se pudo generar el reporte.', 'error');
        } finally {
            setGenerando('');
        }
    }

    // ── Reporte Citas ───────────────────────────────────────────
    async function generarReporteCitas() {
        if (!fechaInicio || !fechaFin) {
            Swal.fire('Atención', 'Seleccione el rango de fechas.', 'warning');
            return;
        }
        if (fechaInicio > fechaFin) {
            Swal.fire('Atención', 'La fecha inicio no puede ser mayor a la fecha fin.', 'warning');
            return;
        }
        setGenerando('citas');
        try {
            const datos = await obtReporteCitas(fechaInicio, fechaFin);

            const doc = new jsPDF({ orientation: 'landscape' });
            const hoy  = new Date().toLocaleDateString('es-BO', { year: 'numeric', month: 'long', day: 'numeric' });
            const ini  = new Date(fechaInicio + 'T00:00:00').toLocaleDateString('es-BO');
            const fin  = new Date(fechaFin   + 'T00:00:00').toLocaleDateString('es-BO');

            // Encabezado
            doc.setFillColor(26, 60, 94);
            doc.rect(0, 0, doc.internal.pageSize.width, 36, 'F');
            doc.setTextColor(255, 255, 255);
            doc.setFontSize(22);
            doc.setFont('helvetica', 'bold');
            doc.text('MINDCARE — Centro Psiquiátrico', 14, 14);
            doc.setFontSize(13);
            doc.setFont('helvetica', 'normal');
            doc.text(`Reporte de Citas: ${ini} al ${fin}`, 14, 26);
            doc.setFontSize(10);
            doc.text(`Generado: ${hoy}`, doc.internal.pageSize.width - 14, 26, { align: 'right' });
            doc.setTextColor(61, 190, 172);
            doc.setFontSize(11);
            doc.text(`Total de citas: ${datos.length}`, 14, 34);

            // Tabla
            autoTable(doc, {
                startY: 44,
                head: [['ID', 'Fecha', 'Hora', 'Paciente', 'CI', 'Médico', 'Especialidad', 'Motivo', 'Estado', 'Notas']],
                body: datos.map(c => [
                    c.id,
                    new Date(c.fecha).toLocaleDateString('es-BO'),
                    c.hora?.substring(0,5),
                    c.paciente,
                    c.ci,
                    c.medico,
                    c.especialidad,
                    c.motivo,
                    c.estado,
                    c.notas?.substring(0, 30) || '—',
                ]),
                headStyles: { fillColor: [26, 60, 94], textColor: 255, fontStyle: 'bold', fontSize: 9 },
                bodyStyles: { fontSize: 8, textColor: [50, 50, 50] },
                alternateRowStyles: { fillColor: [240, 244, 248] },
                styles: { cellPadding: 3, lineColor: [200, 210, 220], lineWidth: 0.3 },
                columnStyles: { 8: { halign: 'center' } },
                margin: { left: 14, right: 14 },
                didDrawPage: (data) => {
                    const pags = doc.internal.getNumberOfPages();
                    doc.setFontSize(8);
                    doc.setTextColor(150);
                    doc.text(`Página ${data.pageNumber} de ${pags}`, doc.internal.pageSize.width / 2, doc.internal.pageSize.height - 8, { align: 'center' });
                    doc.text('MindCare — Sistema de Gestión Psiquiátrica', 14, doc.internal.pageSize.height - 8);
                }
            });

            doc.save(`reporte_citas_${fechaInicio}_al_${fechaFin}.pdf`);
            Swal.fire({ title: `Reporte generado (${datos.length} citas)`, icon: 'success', timer: 2000, showConfirmButton: false });
        } catch (_) {
            Swal.fire('Error', 'No se pudo generar el reporte.', 'error');
        } finally {
            setGenerando('');
        }
    }

    return (
        <>
            <div className="topbar">
                <div>
                    <div className="topbar-titulo">Reportes PDF</div>
                    <div className="topbar-sub">Generación de documentos oficiales</div>
                </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '2rem' }}>
                {/* Card reporte pacientes */}
                <div className="caja-contenido">
                    <div style={{ textAlign: 'center', padding: '2rem 0' }}>
                        <div style={{ fontSize: '5rem', color: 'var(--primario)', marginBottom: '1.5rem' }}>
                            <i className="fas fa-file-pdf" style={{ color: 'var(--rojo)' }} />
                        </div>
                        <h3 style={{ marginBottom: '1rem' }}>Reporte de Pacientes</h3>
                        <p style={{ color: 'var(--gris)', fontSize: '1.4rem', marginBottom: '2.5rem', lineHeight: 1.6 }}>
                            Listado completo de todos los pacientes activos con sus datos clínicos y médico asignado.
                        </p>
                        <button
                            className="btn btn-primario"
                            onClick={generarReportePacientes}
                            disabled={generando === 'pacientes'}
                            style={{ padding: '1.3rem 3rem', fontSize: '1.5rem' }}
                        >
                            {generando === 'pacientes'
                                ? <><i className="fas fa-spinner fa-spin" /> Generando...</>
                                : <><i className="fas fa-download" /> Descargar PDF</>
                            }
                        </button>
                    </div>
                </div>

                {/* Card reporte citas */}
                <div className="caja-contenido">
                    <div style={{ textAlign: 'center', padding: '1rem 0 2rem' }}>
                        <div style={{ fontSize: '5rem', marginBottom: '1.5rem' }}>
                            <i className="fas fa-calendar-alt" style={{ color: 'var(--acento)' }} />
                        </div>
                        <h3 style={{ marginBottom: '1.5rem' }}>Reporte de Citas por Rango</h3>
                        <div style={{ display: 'flex', gap: '1.5rem', marginBottom: '2rem', justifyContent: 'center' }}>
                            <div className="campo" style={{ flex: 1 }}>
                                <label>Fecha inicio</label>
                                <input type="date" value={fechaInicio} onChange={e => setFechaInicio(e.target.value)} />
                            </div>
                            <div className="campo" style={{ flex: 1 }}>
                                <label>Fecha fin</label>
                                <input type="date" value={fechaFin} onChange={e => setFechaFin(e.target.value)} />
                            </div>
                        </div>
                        <button
                            className="btn btn-acento"
                            onClick={generarReporteCitas}
                            disabled={generando === 'citas'}
                            style={{ padding: '1.3rem 3rem', fontSize: '1.5rem' }}
                        >
                            {generando === 'citas'
                                ? <><i className="fas fa-spinner fa-spin" /> Generando...</>
                                : <><i className="fas fa-download" /> Descargar PDF</>
                            }
                        </button>
                    </div>
                </div>
            </div>
        </>
    );
}

export default Reportes;
