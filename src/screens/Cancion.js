import React, { useEffect, useRef, useState } from 'react';
import { View, ScrollView, StyleSheet } from 'react-native';
import { Pressable } from '../components/Pres';
import { Text } from '../components/Texto';
import Ico from '../components/Ico';
import ChordLyrics from '../components/ChordLyrics';
import PartituraViewer, { VisorZoom } from '../components/PartituraViewer';
import { SelectorEsquema } from '../components/Modales';
import { Segmented, BotonDorado, Footer } from '../components/Piezas';
import { useStore } from '../store';
import { useRouter } from '../router';
import { todasSecciones as secciones } from '../data/secciones';
import { transponerTono, INSTRUMENTOS, nombresNotas, infoTono, semitonosHacia, raizTransportada } from '../chords';
import { c, serif, pagina } from '../theme';
import { entrada } from '../movimiento';
import { useLayout } from '../layout';
import { EsqueletoFilas, Esqueleto } from '../components/Esqueleto';

function CancionVista({ id }) {
  const { porId, favs, toggleFav, ajustes, setAjuste } = useStore();
  const { navegar, volver } = useRouter();
  const canto = porId(id);

  const [semis, setSemis] = useState(0);
  const [acordes, setAcordes] = useState(true);
  const [tab, setTab] = useState(() =>
    canto && !canto.letra.trim() && canto.partitura.length ? 'partitura' : 'letra'
  );
  const [visor, setVisor] = useState(null);
  const [panel, setPanel] = useState(false);
  const [capo, setCapo] = useState(0);
  const [instr, setInstr] = useState('c');
  const [esquemaAbierto, setEsquemaAbierto] = useState(false);

  // Desplazamiento automático
  const scrollRef = useRef(null);
  const yRef = useRef(0);
  const [auto, setAuto] = useState(false);
  const [vel, setVel] = useState(2);
  useEffect(() => {
    if (!auto) return undefined;
    let raf;
    let ultimo = performance.now();
    const paso = (t) => {
      const dt = t - ultimo;
      ultimo = t;
      yRef.current += (vel * 12 * dt) / 1000;
      if (scrollRef.current) scrollRef.current.scrollTo({ y: yRef.current, animated: false });
      raf = requestAnimationFrame(paso);
    };
    raf = requestAnimationFrame(paso);
    return () => cancelAnimationFrame(raf);
  }, [auto, vel]);

  if (!canto) {
    return (
      <View style={{ padding: 24 }}>
        <Pressable onPress={volver}><Ico n="arrow-left" s={28} color={c.text} /></Pressable>
        <Text style={{ color: c.muted, fontSize: 18, marginTop: 20 }}>No se encontró este canto.</Text>
      </View>
    );
  }

  const esFav = favs.includes(canto.id);
  const nombres = canto.secciones.map((x) => (secciones.find((y) => y.id === x) || {}).nombre).filter(Boolean);
  const sub = [canto.autor, ...nombres].filter(Boolean).join(' · ');
  const tonoMostrado = transponerTono(canto.tono, semis, ajustes.notacion) || '–';
  const { ancha } = useLayout();
  const nPart = canto.partitura.length;
  const instrumento = INSTRUMENTOS.find((x) => x.id === instr) || INSTRUMENTOS[0];
  const info = infoTono(canto.tono);
  const raizActual = raizTransportada(canto.tono, semis);
  const notas = nombresNotas(ajustes.notacion);
  const cambiarFuente = (d) => setAjuste('fuente', Math.max(12, Math.min(30, ajustes.fuente + d)));

  const letraEl = canto.letra.trim() ? (
    <ChordLyrics letra={canto.letra} semitonos={semis - capo} notacion={ajustes.notacion} mostrarAcordes={acordes} tam={ajustes.fuente} />
  ) : (
    <View style={s.vacio}>
      <Text style={s.vacioTxt}>Este canto aún no tiene letra con acordes.</Text>
      <BotonDorado texto="Agregar letra" icono="pencil" outline onPress={() => navegar('/editar/' + canto.id)} />
    </View>
  );
  const hayImagen = canto.partitura.some((x) => x.tipo === 'foto' || x.tipo === 'imagen' || x.tipo === 'pdf');
  const partEl = nPart ? (
    <View>
      {hayImagen && (
        <Pressable onPress={() => navegar('/transponer/' + canto.id)} style={s.panelBtn} accessibilityLabel="Transponer esta partitura">
          <Ico n="swap-vertical-bold" s={20} color={c.gold} />
          <Text style={s.panelBtnTxt}>Transponer esta partitura (foto/PDF): convertir a notas y cambiar de tono</Text>
        </Pressable>
      )}
      <PartituraViewer items={canto.partitura} onAbrirImagen={setVisor} semitonos={semis + instrumento.semis} titulo={canto.titulo} />
    </View>
  ) : (
    <View style={s.vacio}>
      <Ico n="image-multiple-outline" s={64} color={c.border} />
      <Text style={s.vacioTxt}>Este canto aún no tiene partitura.</Text>
      <BotonDorado texto="Agregar partitura con foto" icono="camera" onPress={() => navegar('/editar/' + canto.id)} />
    </View>
  );

  return (
    <View style={{ flex: 1 }}>
      <ScrollView
        ref={scrollRef}
        style={{ flex: 1 }}
        contentContainerStyle={[pagina, { padding: 16, paddingBottom: 140 }]}
        scrollEventThrottle={16}
        onScrollBeginDrag={() => setAuto(false)}
        onScroll={(e) => {
          const { contentOffset, layoutMeasurement, contentSize } = e.nativeEvent;
          if (!auto) yRef.current = contentOffset.y;
          else if (contentOffset.y + layoutMeasurement.height >= contentSize.height - 2) setAuto(false);
        }}
      >
        <View style={s.barra}>
          <Pressable onPress={volver} hitSlop={10} accessibilityLabel="Volver">
            <Ico n="arrow-left" s={30} color={c.gold} />
          </Pressable>
          <View style={{ flexDirection: 'row', gap: 26 }}>
            <Pressable onPress={() => toggleFav(canto.id)} hitSlop={10} accessibilityLabel="Favorito">
              <Ico n={esFav ? 'heart' : 'heart-outline'} s={30} color={c.gold} />
            </Pressable>
            <Pressable onPress={() => setEsquemaAbierto(true)} hitSlop={10} accessibilityLabel="Agregar a esquema">
              <Ico n="playlist-plus" s={30} color={c.gold} />
            </Pressable>
            <Pressable onPress={() => navegar('/editar/' + canto.id)} hitSlop={10} accessibilityLabel="Editar">
              <Ico n="pencil" s={28} color={c.gold} />
            </Pressable>
          </View>
        </View>

        <View style={s.herramientas}>
          <Pressable onPress={() => setSemis((v) => v - 1)} style={s.hBtn} accessibilityLabel="Bajar tono">
            <Ico n="minus" s={28} color={c.gold} />
          </Pressable>
          <View style={s.tono}>
            <Text style={s.tonoEt}>Tono</Text>
            <Text style={s.tonoVal}>{tonoMostrado}</Text>
          </View>
          <Pressable onPress={() => setSemis((v) => v + 1)} style={s.hBtn} accessibilityLabel="Subir tono">
            <Ico n="plus" s={28} color={c.gold} />
          </Pressable>
          <View style={s.sep} />
          <Pressable onPress={() => cambiarFuente(-1)} style={s.hBtn} accessibilityLabel="Letra más pequeña">
            <Ico n="format-font-size-decrease" s={28} color={c.gold} />
          </Pressable>
          <Pressable onPress={() => cambiarFuente(1)} style={s.hBtn} accessibilityLabel="Letra más grande">
            <Ico n="format-font-size-increase" s={28} color={c.gold} />
          </Pressable>
          <View style={s.sep} />
          <Pressable onPress={() => setAcordes((v) => !v)} style={s.hBtn} accessibilityLabel="Mostrar u ocultar acordes">
            <Ico n="guitar-acoustic" s={28} color={acordes ? c.gold : c.muted} />
          </Pressable>
          <Pressable
            onPress={() => setAjuste('notacion', ajustes.notacion === 'latino' ? 'americano' : 'latino')}
            style={s.notacion}
          >
            <Text style={s.notacionTxt}>{ajustes.notacion === 'latino' ? 'DoRe' : 'ABC'}</Text>
          </Pressable>
        </View>

        <Pressable onPress={() => setPanel((v) => !v)} style={s.panelBtn} accessibilityLabel="Opciones de transposición">
          <Ico n="swap-vertical" s={20} color={c.gold} />
          <Text style={s.panelBtnTxt}>
            Transponer{semis ? ' · ' + (semis > 0 ? '+' : '') + semis : ''}{capo ? ' · cejilla ' + capo : ''}{instr !== 'c' ? ' · ' + instrumento.nombre : ''}
          </Text>
          <Ico n={panel ? 'chevron-up' : 'chevron-down'} s={20} color={c.gold} />
        </Pressable>
        {panel && (
          <View style={s.panel}>
            {info ? (
              <>
                <Text style={s.panelEt}>Ir a tono</Text>
                <View style={s.rejilla}>
                  {notas.map((n, i) => (
                    <Pressable
                      key={n}
                      onPress={() => setSemis(semitonosHacia(canto.tono, i))}
                      style={[s.celda, raizActual === i && { backgroundColor: c.gold }]}
                      accessibilityLabel={'Ir al tono ' + n}
                    >
                      <Text style={[s.celdaTxt, raizActual === i && { color: c.onGold }]}>{n + info.suf}</Text>
                    </Pressable>
                  ))}
                </View>
                <Pressable onPress={() => setSemis(0)} style={{ alignSelf: 'flex-start', marginTop: 8 }}>
                  <Text style={{ color: c.gold, fontSize: 14 }}>Volver al tono original ({canto.tono})</Text>
                </Pressable>
              </>
            ) : (
              <Text style={s.panelEt}>Escribe el tono original del canto (p. ej. Do, Lam) para elegir el tono destino.</Text>
            )}
            <Text style={[s.panelEt, { marginTop: 16 }]}>Cejilla (los acordes se muestran como formas)</Text>
            <View style={s.rejilla}>
              {[0, 1, 2, 3, 4, 5, 6, 7].map((n) => (
                <Pressable key={n} onPress={() => setCapo(n)} style={[s.celda, { minWidth: 44 }, capo === n && { backgroundColor: c.gold }]} accessibilityLabel={'Cejilla ' + n}>
                  <Text style={[s.celdaTxt, capo === n && { color: c.onGold }]}>{n === 0 ? 'Sin' : n}</Text>
                </Pressable>
              ))}
            </View>
            <Text style={[s.panelEt, { marginTop: 16 }]}>Instrumento (partitura escrita)</Text>
            <View style={s.rejilla}>
              {INSTRUMENTOS.map((x) => (
                <Pressable key={x.id} onPress={() => setInstr(x.id)} style={[s.celda, instr === x.id && { backgroundColor: c.gold }]}>
                  <Text style={[s.celdaTxt, instr === x.id && { color: c.onGold }]}>{x.nombre}</Text>
                </Pressable>
              ))}
            </View>
            <Text style={{ color: c.muted, fontSize: 13, marginTop: 6 }}>{instrumento.detalle}</Text>
          </View>
        )}

        <Text style={[s.titulo, entrada(60, 8)]}>{canto.titulo}</Text>
        {!!sub && <Text style={s.sub}>{sub}</Text>}

        {!(ancha && nPart > 0) && <Segmented
          style={{ marginTop: 18, marginBottom: 18 }}
          opciones={[
            { id: 'letra', label: 'Letra y acordes' },
            { id: 'partitura', label: nPart ? 'Partitura (' + nPart + ')' : 'Partitura' },
          ]}
          valor={tab}
          onChange={setTab}
        />}
        {ancha && nPart > 0 && <View style={{ height: 16 }} />}

        {ancha && nPart > 0 ? (
          <View style={{ flexDirection: 'row', gap: 20, alignItems: 'flex-start' }}>
            <View style={{ flex: 1 }}>{letraEl}</View>
            <View style={{ flex: 1.1 }}>{partEl}</View>
          </View>
        ) : tab === 'letra' ? (
          letraEl
        ) : (
          partEl
        )}
        <Footer />
      </ScrollView>

      <View style={[s.flotantes, entrada(400, 16, 500)]} pointerEvents="box-none">
        <Pressable
          style={s.flotante}
          onPress={() => {
            setAuto(false);
            yRef.current = 0;
            if (scrollRef.current) scrollRef.current.scrollTo({ y: 0, animated: true });
          }}
          accessibilityLabel="Ir arriba"
        >
          <Ico n="arrow-collapse-up" s={28} color={c.gold} />
        </Pressable>
        <View>
          <Pressable style={[s.flotante, s.flotanteAuto, auto && { backgroundColor: c.gold }]} onPress={() => setAuto((v) => !v)}>
            <Ico n="chevron-double-down" s={30} color={auto ? c.onGold : c.gold} />
            <Text style={[s.autoTxt, auto && { color: c.onGold }]}>Auto</Text>
          </Pressable>
          <Pressable style={s.vel} onPress={() => setVel((v) => (v >= 6 ? 1 : v + 1))} accessibilityLabel="Velocidad">
            <Text style={s.velTxt}>{vel}</Text>
          </Pressable>
        </View>
      </View>

      <SelectorEsquema visible={esquemaAbierto} cantoId={canto.id} onCerrar={() => setEsquemaAbierto(false)} />
      {!!visor && <VisorZoom uri={visor} onCerrar={() => setVisor(null)} />}
    </View>
  );
}

const s = StyleSheet.create({
  panelBtn: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 10, backgroundColor: c.card, borderRadius: 14, paddingHorizontal: 14, paddingVertical: 12 },
  panelBtnTxt: { color: c.gold, fontSize: 15, fontWeight: '600', flex: 1 },
  panel: { backgroundColor: c.card, borderRadius: 14, padding: 14, marginTop: 8 },
  panelEt: { color: c.muted, fontSize: 14, marginBottom: 8 },
  rejilla: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  celda: { minWidth: 56, alignItems: 'center', borderWidth: 1, borderColor: c.border, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 10 },
  celdaTxt: { color: c.text, fontSize: 15, fontWeight: '600' },
  barra: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 8 },
  herramientas: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', backgroundColor: c.card, borderRadius: 18, padding: 6, marginTop: 14 },
  hBtn: { width: 38, height: 52, alignItems: 'center', justifyContent: 'center' },
  tono: { backgroundColor: c.card2, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 6, alignItems: 'center', minWidth: 64 },
  tonoEt: { color: c.muted, fontSize: 14 },
  tonoVal: { color: c.text, fontSize: 24, fontWeight: '600' },
  sep: { width: 1, height: 30, backgroundColor: c.border, marginHorizontal: 2 },
  notacion: { borderWidth: 1.5, borderColor: c.gold, borderRadius: 12, paddingHorizontal: 10, paddingVertical: 10, marginLeft: 'auto' },
  notacionTxt: { color: c.gold, fontSize: 17, fontWeight: '700' },
  titulo: { color: c.text, fontSize: 40, fontFamily: serif, marginTop: 26 },
  sub: { color: c.muted, fontSize: 19, marginTop: 6 },
  vacio: { alignItems: 'center', gap: 18, paddingVertical: 40 },
  vacioTxt: { color: c.muted, fontSize: 19, textAlign: 'center' },
  flotantes: { position: 'absolute', right: 16, bottom: 24, alignItems: 'flex-end', gap: 14 },
  flotante: { width: 62, height: 62, borderRadius: 31, backgroundColor: c.card, borderWidth: 1, borderColor: c.border, alignItems: 'center', justifyContent: 'center' },
  flotanteAuto: { width: 78, height: 78, borderRadius: 39 },
  autoTxt: { color: c.muted, fontSize: 13, marginTop: -4 },
  vel: { position: 'absolute', top: -8, left: -8, width: 30, height: 30, borderRadius: 15, backgroundColor: c.gold, alignItems: 'center', justifyContent: 'center' },
  velTxt: { color: c.onGold, fontWeight: '800', fontSize: 15 },
});

// Espera a que carguen los cantos guardados en el navegador (IndexedDB) antes de mostrar el canto.
export default function Cancion({ id }) {
  const { cargado } = useStore();
  if (!cargado)
    return (
      <View style={{ flex: 1, padding: 16, paddingTop: 40, gap: 14 }}>
        <Esqueleto w="60%" h={36} />
        <Esqueleto w="35%" h={18} />
        <View style={{ height: 10 }} />
        <EsqueletoFilas n={4} />
      </View>
    );
  return <CancionVista id={id} />;
}
