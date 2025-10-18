import { readFileSync } from "fs";
function check_filtered(fp,filts){
    for(let filt of filts){
        if(fp.file == filt.file &&
            fp.line == filt.line &&
            fp.code == filt.code)
        {
            return fp;
        }
    }
    return null
}
export function filter_fps(fps){
    const filtered_fps = JSON.parse(readFileSync("fps_filt.json","utf-8"));
    let res = [];
    for(let fp of fps){
        const f = check_filtered(fp,filtered_fps);
        if(f){
            res.push(f);
        }
    }
    return res;
}


