const HLSRepeatVod = require('../index.js');
const fs = require('fs');
const http = require('http');
const Readable = require('stream').Readable;

describe("HLSRepeatVod", () => {
  let mockMasterManifest;
  let mockMediaManifest;

  beforeEach(() => {
    mockMasterManifest = () => {
      return fs.createReadStream('testvectors/hls1/master.m3u8')
    };
    mockMediaManifest = (bw) => {
      const bwmap = {
        4497000: "0",
        2497000: "1"
      }
      return fs.createReadStream(`testvectors/hls1/index_${bwmap[bw]}_av.m3u8`);
    };
  });

  it("can create a 9 seconds long HLS by repeating a 3 sec HLS three times", done => {
    const mockVod = new HLSRepeatVod('http://mock.com/mock.m3u8', 3, {});

    // An example on how it can be initiated from a string instead of URL
    const masterManifest = fs.readFileSync('testvectors/hls1/master.m3u8', 'utf8');
    let masterManifestStream = new Readable();
    masterManifestStream.push(masterManifest);
    masterManifestStream.push(null);

    mockVod.load(() => { return masterManifestStream }, mockMediaManifest)
    .then(() => {
      const bandwidths = mockVod.getBandwidths();
      bandwidths.map(bw => {
        const manifest = mockVod.getMediaManifest(bw);
        const lines = manifest.split("\n");
        expect(lines[9].match(/segment1_\d+_av.ts/)).not.toBeNull();
        expect(lines[10]).toEqual('#EXT-X-DISCONTINUITY');
        expect(lines[12].match(/segment1_\d+_av.ts/)).not.toBeNull();
        expect(lines[13]).toEqual('#EXT-X-DISCONTINUITY');
        expect(lines[15].match(/segment1_\d+_av.ts/)).not.toBeNull();
      });
      done();
    });
  });

  it("can create a audio manifest", done => {
    const mockVod = new HLSRepeatVod('http://mock.com/mock.m3u8', 3, {});

    // An example on how it can be initiated from a string instead of URL
    const masterManifest = fs.readFileSync('testvectors/hls_demuxed/master.m3u8', 'utf8');
    const mediaManifest = fs.readFileSync('testvectors/hls_demuxed/8850073.m3u8', 'utf8');
    const audioManifest = fs.readFileSync('testvectors/hls_demuxed/aac-en.m3u8', 'utf8');
    let masterManifestStream = new Readable();
    masterManifestStream.push(masterManifest);
    masterManifestStream.push(null);

    let mediaManifestStream = new Readable();
    mediaManifestStream.push(mediaManifest);
    mediaManifestStream.push(null);

    let audioManifestStream = new Readable();
    audioManifestStream.push(audioManifest);
    audioManifestStream.push(null);

    mockVod.load(() => { return masterManifestStream }, () => { return mediaManifestStream }, () => { return audioManifestStream })
    .then(() => {
        const manifest = mockVod.getAudioManifest("aac","en");
        const lines = manifest.split("\n");
        expect(lines[76].match(/seg_en_\d+.ts/)).not.toBeNull();
        expect(lines[77]).toEqual('#EXT-X-DISCONTINUITY');
        expect(lines[78].match("#EXT-X-CUE-OUT:DURATION=15.120000000000001")).not.toBeNull();
        expect(lines[84].match("#EXT-X-CUE-IN")).not.toBeNull();
        expect(lines[147].match(/seg_en_\d+.ts/)).not.toBeNull();
        expect(lines[148]).toEqual('#EXT-X-DISCONTINUITY');
        expect(lines[149].match("#EXT-X-CUE-OUT:DURATION=15.120000000000001")).not.toBeNull();
        expect(lines[155].match("#EXT-X-CUE-IN")).not.toBeNull();
        expect(lines[218].match(/seg_en_\d+.ts/)).not.toBeNull();
      done();
    });
  });


  it("can repeat a cmaf audio manifest", done => {
    const mockVod = new HLSRepeatVod('http://mock.com/mock.m3u8', 3, {});

    // An example on how it can be initiated from a string instead of URL
    const masterManifest = fs.readFileSync('testvectors/hls_demuxed_cmaf/master.m3u8', 'utf8');
    const mediaManifest = (bw) => { 
      const bwmap = {
        454000: "0",
        984000: "1",
        1726000: "2",
        2786000: "3",
        3846000: "4",
      }
      return fs.createReadStream(`testvectors/hls_demuxed_cmaf/level_${bwmap[bw]}.m3u8`);
    };
    const audioManifest = fs.readFileSync('testvectors/hls_demuxed_cmaf/audio.m3u8');
    let masterManifestStream = new Readable();
    masterManifestStream.push(masterManifest);
    masterManifestStream.push(null);

    let audioManifestStream = new Readable();
    audioManifestStream.push(audioManifest);
    audioManifestStream.push(null);

    mockVod.load(() => { return masterManifestStream }, mediaManifest, () => { return audioManifestStream })
    .then(() => {
        const manifest = mockVod.getAudioManifest("audio-aacl-128","Svenska");
        const lines = manifest.split("\n");
        expect(lines[27].match("hls/4fef8b00-6d0b-11ed-89b6-2b1a288899a0_20356478-audio=128000-104")).not.toBeNull();
        expect(lines[28].match(`#EXT-X-MAP:URI="https://vod.streaming.a2d.tv/a07ff4eb-6770-4805-a0ad-a4d1b127880d/4fef8b00-6d0b-11ed-89b6-2b1a288899a0_20356478.ism/hls/4fef8b00-6d0b-11ed-89b6-2b1a288899a0_20356478-audio=128000.m4s"`)).not.toBeNull();
        expect(lines[29]).toEqual('#EXT-X-DISCONTINUITY');
        expect(lines[47].match("hls/4fef8b00-6d0b-11ed-89b6-2b1a288899a0_20356478-audio=128000-104")).not.toBeNull();
        expect(lines[28].match(`#EXT-X-MAP:URI="https://vod.streaming.a2d.tv/a07ff4eb-6770-4805-a0ad-a4d1b127880d/4fef8b00-6d0b-11ed-89b6-2b1a288899a0_20356478.ism/hls/4fef8b00-6d0b-11ed-89b6-2b1a288899a0_20356478-audio=128000.m4s"`)).not.toBeNull();
        expect(lines[49]).toEqual('#EXT-X-DISCONTINUITY');
        expect(lines[67].match("hls/4fef8b00-6d0b-11ed-89b6-2b1a288899a0_20356478-audio=128000-104")).not.toBeNull();
      done();
    });
  });

  it("can generate HLS from a downloaded HLS", done => {
    const hlsVod = new HLSRepeatVod('http://testcontent.eyevinn.technology/slates/ottera/playlist.m3u8', 3);
    hlsVod.load()
    .then(() => {
      const bandwidths = hlsVod.getBandwidths();
      bandwidths.map(bw => {
        const manifest = hlsVod.getMediaManifest(bw);
        expect(manifest).not.toBe('');
      });
      done();
    });
  });

  it("can create a combined video, audio and subtitle manifest", done => {
    const mockVod = new HLSRepeatVod('http://mock.com/mock.m3u8', 3, {});

    // Load all test files
    const masterManifest = fs.readFileSync('testvectors/hls_demuxed_subs/master.m3u8', 'utf8');
    const mediaManifest = fs.readFileSync('testvectors/hls_demuxed_subs/8850073.m3u8', 'utf8');
    const audioManifest = fs.readFileSync('testvectors/hls_demuxed_subs/aac-en.m3u8', 'utf8');
    const subtitleManifest = fs.readFileSync('testvectors/hls_demuxed_subs/text-en.m3u8', 'utf8');
    
    // Create streams for each manifest
    let masterManifestStream = new Readable();
    masterManifestStream.push(masterManifest);
    masterManifestStream.push(null);

    let mediaManifestStream = new Readable();
    mediaManifestStream.push(mediaManifest);
    mediaManifestStream.push(null);

    let audioManifestStream = new Readable();
    audioManifestStream.push(audioManifest);
    audioManifestStream.push(null);

    let subtitleManifestStream = new Readable();
    subtitleManifestStream.push(subtitleManifest);
    subtitleManifestStream.push(null);

    // Load all manifests
    mockVod.load(
      () => { return masterManifestStream }, 
      () => { return mediaManifestStream }, 
      () => { return audioManifestStream },
      () => { return subtitleManifestStream }
    )
    .then(() => {
      // Test video manifest
      const videoManifest = mockVod.getMediaManifest(8850073);
      const videoLines = videoManifest.split("\n");
      expect(videoLines.some(line => line.match(/\.ts/))).toBeTruthy();
      expect(videoLines.some(line => line === '#EXT-X-DISCONTINUITY')).toBeTruthy();
      
      // Test audio manifest
      const audioManifest = mockVod.getAudioManifest("aac", "en");
      const audioLines = audioManifest.split("\n");
      expect(audioLines.some(line => line.match(/audio\/seg_en_\d+\.ts/))).toBeTruthy();
      expect(audioLines.some(line => line === '#EXT-X-DISCONTINUITY')).toBeTruthy();
      
      // Test subtitle manifest
      const subtitleManifest = mockVod.getSubtitleManifest("text", "en");
      const subtitleLines = subtitleManifest.split("\n");
      expect(subtitleLines.some(line => line.match(/text\/seg_\d+\.vtt/))).toBeTruthy();
      expect(subtitleLines.some(line => line === '#EXT-X-DISCONTINUITY')).toBeTruthy();
      
      // Verify all manifests have the correct number of segments (original * repetitions)
      // Count segments in video manifest
      const videoSegmentCount = videoLines.filter(line => line.match(/\.ts/)).length;
      const originalVideoSegmentCount = videoSegmentCount / mockVod.repetitions;
      expect(videoSegmentCount).toEqual(originalVideoSegmentCount * mockVod.repetitions);
      
      // Count segments in audio manifest
      const audioSegmentCount = audioLines.filter(line => line.match(/audio\/seg_en_\d+\.ts/)).length;
      const originalAudioSegmentCount = audioSegmentCount / mockVod.repetitions;
      expect(audioSegmentCount).toEqual(originalAudioSegmentCount * mockVod.repetitions);
      
      // Count segments in subtitle manifest
      const subtitleSegmentCount = subtitleLines.filter(line => line.match(/text\/seg_\d+\.vtt/)).length;
      const originalSubtitleSegmentCount = subtitleSegmentCount / mockVod.repetitions;
      expect(subtitleSegmentCount).toEqual(originalSubtitleSegmentCount * mockVod.repetitions);
      
      done();
    });
  });

  describe("when a manifest can't be used", () => {
    const MASTER = [
      '#EXTM3U',
      '#EXT-X-MEDIA:TYPE=AUDIO,GROUP-ID="aac",LANGUAGE="en",NAME="en",URI="audio.m3u8"',
      '#EXT-X-MEDIA:TYPE=SUBTITLES,GROUP-ID="text",LANGUAGE="en",NAME="en",URI="subtitles.m3u8"',
      '#EXT-X-STREAM-INF:BANDWIDTH=1000000,RESOLUTION=640x360,AUDIO="aac",SUBTITLES="text"',
      'video.m3u8',
      ''
    ].join('\n');
    const MEDIA = '#EXTM3U\n#EXT-X-TARGETDURATION:4\n#EXTINF:4.0,\nseg1.ts\n#EXT-X-ENDLIST\n';
    const NO_ENTRIES = '#EXTM3U\n#EXT-X-TARGETDURATION:4\n#EXT-X-ENDLIST\n';
    const MANIFESTS = {
      '/master.m3u8': MASTER,
      '/video.m3u8': MEDIA,
      '/audio.m3u8': MEDIA,
      '/subtitles.m3u8': MEDIA
    };
    const BAD_RESPONSES = {
      'an error status and no body': [res => { res.statusCode = 500; res.end(); }, /status 500/],
      'an error status and a body': [res => { res.statusCode = 404; res.end('{"message":"Not found"}'); }, /status 404/],
      'an empty body': [res => res.end(), /No (variants|segments)/],
      'no entries': [res => res.end(NO_ENTRIES), /No (variants|segments)/],
      'a body that cannot be decompressed': [res => { res.setHeader('Content-Encoding', 'gzip'); res.end('not gzip'); }, /header check/]
    };
    let server;
    let badUrl;
    let respondBadly;

    beforeEach(done => {
      badUrl = null;
      server = http.createServer((req, res) => {
        if (req.url === badUrl) {
          respondBadly(res);
        } else {
          res.end(MANIFESTS[req.url]);
        }
      });
      server.listen(0, '127.0.0.1', done);
    });

    afterEach(done => server.close(done));

    const load = () => {
      const vod = new HLSRepeatVod(`http://127.0.0.1:${server.address().port}/master.m3u8`, 3);
      return vod.load().then(() => vod);
    };

    it("loads the same manifests when they are fine", async () => {
      const vod = await load();
      [vod.getMediaManifest(1000000), vod.getAudioManifest('aac', 'en'), vod.getSubtitleManifest('text', 'en')].forEach(manifest => {
        expect(manifest.match(/seg1\.ts/g).length).toBe(3);
      });
    });

    Object.keys(MANIFESTS).forEach(url => {
      Object.keys(BAD_RESPONSES).forEach(what => {
        it(`rejects when ${url} has ${what}`, async () => {
          const [respond, reason] = BAD_RESPONSES[what];
          badUrl = url;
          respondBadly = respond;
          await expectAsync(load()).toBeRejectedWithError(reason);
        });
      });
    });

    it("rejects when an injected manifest has no segments", async () => {
      const vod = new HLSRepeatVod('http://mock.com/mock.m3u8', 3);
      const noEntries = () => {
        const stream = new Readable();
        stream.push(NO_ENTRIES);
        stream.push(null);
        return stream;
      };
      await expectAsync(vod.load(mockMasterManifest, noEntries)).toBeRejectedWithError(/No segments/);
    });
  });
});
