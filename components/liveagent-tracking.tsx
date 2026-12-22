import Script from "next/script";

/**
 * LiveAgent visit tracking and the Magical Hello chat button.
 * One tracker serves both. The button id is the public chat widget, not an API key.
 */
const tracker = `(function(d, src, c) { var t=d.scripts[d.scripts.length - 1],s=d.createElement('script');s.id='la_x2s6df8d';s.defer=true;s.src=src;s.onload=s.onreadystatechange=function(){var rs=this.readyState;if(rs&&(rs!='complete')&&(rs!='loaded')){return;}c(this);};t.parentElement.insertBefore(s,t.nextSibling);})(document,'https://magicalhello.ladesk.com/scripts/track.js',function(e){ LiveAgent.createButton('2dw1dr3x', e); });`;

export function LiveAgentTracking() {
  return (
    <Script id="liveagent-tracking" strategy="afterInteractive">
      {tracker}
    </Script>
  );
}
