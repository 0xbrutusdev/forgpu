/** Emphasize chain copy without inserting markup into attributes or code samples. */
export function highlightChainText(root){
  const document=root.ownerDocument;
  function visit(node){
    if(node.nodeType===1){
      if(['SCRIPT','STYLE','SVG','CODE','PRE','TEXTAREA','SELECT','OPTION'].includes(node.tagName)||node.classList.contains('chain-highlight'))return;
      for(const child of [...node.childNodes])visit(child);
    }else if(node.nodeType===3&&node.textContent.includes('BNB Smart Chain')){
      const parts=node.textContent.split('BNB Smart Chain'),fragment=document.createDocumentFragment();
      parts.forEach((part,i)=>{if(i){const mark=document.createElement('strong');mark.className='chain-highlight';mark.textContent='BNB Smart Chain';fragment.append(mark);}if(part)fragment.append(document.createTextNode(part));});
      node.replaceWith(fragment);
    }
  }
  visit(root);
}
