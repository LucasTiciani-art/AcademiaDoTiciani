function success(res, data = {}, message = 'Operação realizada com sucesso', status = 200) {
  return res.status(status).json({ success: true, message, data });
}

function error(res, message = 'Não foi possível realizar a operação', status = 400, errors = []) {
  return res.status(status).json({ success: false, message, errors });
}

module.exports = { success, error };
